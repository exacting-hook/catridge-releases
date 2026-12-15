// Catridge's weekly backup of the recompiled games' releases (`src-tauri/src/recomps/backups.rs` reads it).
//
//   node tools/recomp-backup.mjs [recomps/v1]
//
// Runs in the catridge-releases repository (`.github/workflows/recomp-backups.yml`, its own token). The plan comes from
// `recomp-plan.mjs` (a copy of Catridge's own release and trust rules) over the marketplace plugins in that folder: the
// projects Catridge offers itself, not every RecompLauncher listing. Each file is
// downloaded from the project, checked against the plan's SHA-256 (the one an install checks), and uploaded to the release
// `recomp-backups` of the public catridge-releases repository as `<id>__<name>`, with `backups.json` as the index. A file
// already there with the same SHA-256 isn't sent again. A project the plan couldn't read this week keeps last week's copy;
// one that left the catalog, or whose license doesn't allow passing builds on, is removed.
//
// Environment: GH_TOKEN (writes to the repository), REPO (default exacting-hook/catridge-releases), BUDGET_MINUTES (300),
// DRY_RUN=1 (check and print, upload nothing).
import { createHash } from "node:crypto";
import { createWriteStream, openAsBlob, readFileSync, rmSync, mkdtempSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { makePlan } from "./recomp-plan.mjs";

const REPO = process.env.REPO || "exacting-hook/catridge-releases";
const TAG = "recomp-backups";

const INDEX = "backups.json";
const TOKEN = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
const DRY = process.env.DRY_RUN === "1";
const DEADLINE = Date.now() + Number(process.env.BUDGET_MINUTES || 300) * 60_000;
/** GitHub's limit for one release file is 2 GiB. */
const MAX_FILE = 2 * 1024 ** 3 - 1;

if (!TOKEN) throw new Error("GH_TOKEN is needed");
const from = process.argv[2] || "recomps/v1";
const plan = from.endsWith(".json") ? JSON.parse(readFileSync(from, "utf8")) : await makePlan(from, TOKEN);

const api = async (path, init = {}) => {
  const r = await fetch(path.startsWith("https://") ? path : `https://api.github.com${path}`, {
    ...init,
    headers: { authorization: `Bearer ${TOKEN}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", "user-agent": "catridge-backup", ...init.headers },
  });
  if (!r.ok && r.status !== 404) throw new Error(`${init.method || "GET"} ${path}: ${r.status} ${await r.text()}`);
  return r;
};

const assetName = (id, name) => `${id}__${name}`.replace(/[^A-Za-z0-9._-]/g, "_");
const downloadUrl = (tag, name) => `https://github.com/${REPO}/releases/download/${tag}/${name}`;

async function release(tag) {
  const r = await api(`/repos/${REPO}/releases/tags/${tag}`);
  if (r.status !== 404) return r.json();
  if (DRY) return { id: 0, tag_name: tag, assets: [] };
  const made = await api(`/repos/${REPO}/releases`, {
    method: "POST",
    body: JSON.stringify({
      tag_name: tag,
      name: "Recompiled games: Catridge's backups",
      body: "Catridge's weekly copy of the release each recompiled-game project offers, used only when the project's own host can't be reached. Every file is the project's own, checked against the same SHA-256 an install checks. Licenses and sources: see backups.json (each project's `license` and `upstream`; copyleft projects' source at the same tag is here too).",
      make_latest: "false",
    }),
  });
  return made.json();
}

/** Every asset of the release (the release object lists at most 1000; page through them). */
async function allAssets(rel) {
  if (!rel.id) return [];
  const out = [];
  for (let page = 1; ; page++) {
    const r = await api(`/repos/${REPO}/releases/${rel.id}/assets?per_page=100&page=${page}`);
    const got = await r.json();
    out.push(...got);
    if (got.length < 100) return out;
  }
}

async function oldIndex(assets) {
  const a = assets.find((x) => x.name === INDEX);
  if (!a) return { projects: {} };
  const r = await api(a.url, { headers: { accept: "application/octet-stream" } });
  return JSON.parse(await r.text());
}

/** Download `url` to `file`, returning its SHA-256 and size. GitHub's API (a source zipball) gets the token. */
async function fetchFile(url, file, max) {
  const headers = { "user-agent": "catridge-backup" };
  if (url.startsWith("https://api.github.com/")) headers.authorization = `Bearer ${TOKEN}`;
  const r = await fetch(url, { headers, redirect: "follow" });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const hash = createHash("sha256");
  let size = 0;
  const count = new Transform({
    transform(chunk, _, done) {
      size += chunk.length;
      if (size > max) return done(new Error(`${url} is larger than ${max} bytes`));
      hash.update(chunk);
      done(null, chunk);
    },
  });
  await pipeline(Readable.fromWeb(r.body), count, createWriteStream(file));
  return { sha256: hash.digest("hex"), size };
}

async function upload(rel, name, file, existing) {
  if (existing) await api(`/repos/${REPO}/releases/assets/${existing.id}`, { method: "DELETE" });
  const body = await openAsBlob(file);
  const r = await api(`https://uploads.github.com/repos/${REPO}/releases/${rel.id}/assets?name=${encodeURIComponent(name)}`, {
    method: "POST",
    headers: { "content-type": "application/octet-stream", "content-length": String(statSync(file).size) },
    body,
  });
  return r.json();
}

const rel = await release(TAG);
const indexAssets = await allAssets(rel);
const old = await oldIndex(indexAssets);
const byName = new Map(indexAssets.map((a) => [a.name, a]));
const index = { generated: new Date().toISOString(), repo: REPO, projects: {} };
const work = mkdtempSync(join(tmpdir(), "recomp-backup-"));
const catalog = new Set(plan.catalog);
const licenseSkips = new Set(plan.skipped.filter((s) => s.reason.startsWith("license")).map((s) => s.id));
const report = { kept: [], updated: [], carried: [], failed: [], removed: [] };

/** Files already kept, by content: `sha:<sha256>` and `from:<the project's address>` (a source zip's checksum is only
 * known once downloaded). Two projects with the same file (Chains of Olympus and Ghost of Sparta share one launcher)
 * share one copy, and an unchanged file is never downloaded or uploaded again. */
const stored = new Map();
const keep = (f) => {
  if (f.sha256) stored.set(`sha:${f.sha256}`, f);
  if (f.from) stored.set(`from:${f.from}`, f);
};
const present = new Set([...byName.values()].map((a) => a.browser_download_url));
for (const e of Object.values(old.projects || {})) for (const f of e.files || []) if (present.has(f.url)) keep(f);

try {
  for (const [id, p] of Object.entries(plan.projects)) {
    const before = old.projects?.[id];
    const files = [];
    let ok = true;
    for (const f of p.files) {
      if (Date.now() > DEADLINE) {
        ok = false;
        report.failed.push(`${id}: out of time`);
        break;
      }
      const name = assetName(id, f.name);
      const same = (f.sha256 && stored.get(`sha:${f.sha256.toLowerCase()}`)) || (!f.sha256 && stored.get(`from:${f.url}`));
      if (same) {
        files.push({ ...same, name: f.name, kind: f.kind, from: f.url });
        continue;
      }
      const had = before?.files?.find((x) => x.name === f.name && x.kind === f.kind && (f.sha256 ? x.sha256 === f.sha256 : before.tag === p.tag));
      if (had && byName.has(name) && had.url === byName.get(name).browser_download_url) {
        files.push(had);
        continue;
      }
      if (f.size > MAX_FILE) {
        ok = false;
        report.failed.push(`${id}: ${f.name} is larger than GitHub allows`);
        break;
      }
      const tmp = join(work, name);
      try {
        const got = await fetchFile(f.url, tmp, Math.min(p.max_bytes || MAX_FILE, MAX_FILE));
        if (f.sha256 && got.sha256 !== f.sha256.toLowerCase()) throw new Error(`${f.name}: SHA-256 ${got.sha256}, the project's is ${f.sha256}`);
        if (DRY) {
          console.log(`would upload ${name} (${got.size} bytes, ${got.sha256})`);
          files.push({ name: f.name, url: downloadUrl(TAG, name), size: got.size, sha256: got.sha256, kind: f.kind, from: f.url });
          keep(files.at(-1));
        } else if (stored.get(`sha:${got.sha256}`)) {
          // A source zip that turned out to be one already kept.
          files.push({ ...stored.get(`sha:${got.sha256}`), name: f.name, kind: f.kind, from: f.url });
        } else {
          const up = await upload(rel, name, tmp, byName.get(name));
          byName.set(up.name, up);
          files.push({ name: f.name, url: up.browser_download_url, size: got.size, sha256: got.sha256, kind: f.kind, from: f.url });
          keep(files.at(-1));
        }
      } catch (e) {
        // The source archive is extra: a host that won't make one (Forgejo's archive off) never costs the build's copy.
        if (f.kind === "source") {
          report.failed.push(`${id}: source not kept (${e.message})`);
          continue;
        }
        ok = false;
        report.failed.push(`${id}: ${e.message}`);
        break;
      } finally {
        rmSync(tmp, { force: true });
      }
    }
    if (ok) {
      index.projects[id] = { tag: p.tag, channel: p.channel, published: p.published, notes: p.notes, license: p.license, upstream: p.upstream, asset: p.asset, files };
      (files.every((f) => before?.files?.some((x) => x.sha256 === f.sha256)) ? report.kept : report.updated).push(`${id} ${p.tag}`);
    } else if (before) {
      index.projects[id] = before;
      report.carried.push(`${id} ${before.tag} (last copy kept)`);
    }
  }
  // Projects the plan couldn't read this week keep their copy, unless they left the catalog or their license says no.
  for (const [id, e] of Object.entries(old.projects || {})) {
    if (index.projects[id]) continue;
    if (catalog.has(id) && !licenseSkips.has(id)) {
      index.projects[id] = e;
      report.carried.push(`${id} ${e.tag} (not read this week)`);
    } else report.removed.push(id);
  }
  // The index, then every file no project uses any more.
  const text = JSON.stringify(index, null, 1);
  const indexFile = join(work, INDEX);
  await import("node:fs").then((fs) => fs.writeFileSync(indexFile, text));
  if (!DRY) {
    // Unchanged (all but the date): left as it is.
    const same = JSON.stringify({ ...index, generated: "" }) === JSON.stringify({ ...old, generated: "" });
    if (!same) await upload(rel, INDEX, indexFile, indexAssets.find((a) => a.name === INDEX));
    else console.log("Nothing changed this week.");
    const used = new Set(Object.values(index.projects).flatMap((e) => e.files.map((f) => f.url)));
    for (const a of indexAssets) {
      if (a.name !== INDEX && !used.has(a.browser_download_url)) {
        await api(`/repos/${REPO}/releases/assets/${a.id}`, { method: "DELETE" });
        report.removed.push(a.name);
      }
    }
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}

for (const [k, v] of Object.entries(report)) console.log(`${k} (${v.length}):${v.map((x) => `\n  ${x}`).join("")}`);
const summary = process.env.GITHUB_STEP_SUMMARY;
if (summary) {
  const fs = await import("node:fs");
  fs.appendFileSync(summary, `## Recomp backups\n\n${Object.entries(report).map(([k, v]) => `**${k}** (${v.length})\n${v.map((x) => `- ${x}`).join("\n")}`).join("\n\n")}\n`);
}
if (report.failed.length && !Object.keys(index.projects).length) process.exit(1);
