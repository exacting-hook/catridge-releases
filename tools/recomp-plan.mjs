// The weekly backup's plan: for every recompiled game Catridge offers (its marketplace plugins, `recomps/v1`), the release
// a player would install and the files to keep, with the SHA-256 Catridge's own trust rules give each one.
//
// This is a copy of Catridge's rules in `src-tauri/src/recomps/mod.rs` and `commands/recomps.rs` (`parse_releases`,
// `pick_installable`, `asset_name`, `tag_version`, `trusted_sha`, `verify_release_signature`). It runs in the public
// catridge-releases repository, which can't read Catridge's private source. Keep the two in step: a change to how
// Catridge picks a release or checks a file belongs here too.
//
//   import { makePlan } from "./recomp-plan.mjs";
//   const plan = await makePlan("recomps/v1", token);
//
// Plan: { catalog: [ids], projects: { id: { tag, channel, published, notes, license, upstream, asset, max_bytes, files } },
//         skipped: [{ id, reason }] }. A file: { name, url, size, sha256 (null for a GitHub source zip), kind: build|source }.
import { createPublicKey, verify } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";

/** Releases per page (GitHub allows 100, Forgejo/Gitea 50 by default) and pages read (`PAGES_FOR_CHANNELS`). */
const PAGE = 50;
const PAGES = 6;

/** A plugin's entry: what its `catridge.recomp({...})` gives (hooks are functions; none of the plan's rules runs them). */
export function readPlugin(source) {
  let entry = null;
  vm.runInNewContext(source, { catridge: { recomp: (e) => (entry = e) }, console: { log() {}, warn() {}, error() {} } }, { timeout: 2000 });
  if (!entry) throw new Error("the plugin doesn't call catridge.recomp");
  return entry;
}

/** RecompLauncher's `*`/`?` patterns, case aside (`assets::wild`). */
export function wild(pattern, name) {
  const esc = pattern.toLowerCase().replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".");
  return new RegExp(`^${esc}$`, "s").test(name.toLowerCase());
}

/** `{version}`: `v1.2.0` -> `1.2.0`; `launcher-v0.4.0` -> `0.4.0`; otherwise the tag without a leading `v`. */
export function tagVersion(tag) {
  for (let i = 0; i < tag.length; i++) {
    const start = i === 0 || "-_/.".includes(tag[i - 1]);
    if (start && (tag[i] === "v" || tag[i] === "V") && /[0-9]/.test(tag[i + 1] ?? "")) return tag.slice(i + 1);
  }
  return tag.replace(/^v+/, "");
}

const fill = (pattern, tag) => pattern.replaceAll("{tag}", tag).replaceAll("{version}", tagVersion(tag));

/** A file that's for another machine or isn't the game (`assets::other_arch`, `not_a_build`, `for_other_platform`). */
const unwanted = (name) => /(arm64|aarch64|\bx86\b|i686|linux|macos|darwin|\.dmg$|\.appimage$|\.sig$|sha256|checksums?|\.sha)/i.test(name);

/** The asset matching `pattern`: the wanted ones first (`assets::pick`). */
function pickAsset(assets, pattern) {
  const named = assets.filter((a) => wild(pattern, a.name));
  return named.find((a) => !unwanted(a.name)) ?? null;
}

/** `parse_releases`: drafts dropped; the channel from the plugin's `nightly_prefix`, else prerelease = candidate. */
export function parseReleases(json, source) {
  return (Array.isArray(json) ? json : [])
    .filter((r) => !r.draft && typeof r.tag_name === "string")
    .map((r) => {
      const tag = r.tag_name;
      const channel = r.catridge_channel
        ? r.catridge_channel === "nightly" ? "nightly" : r.catridge_channel === "candidate" ? "candidate" : "stable"
        : source.nightly_prefix && tag.startsWith(source.nightly_prefix) ? "nightly"
        : r.prerelease || r.upcoming_release ? "candidate" : "stable";
      const links = r.assets?.links;
      const assets = Array.isArray(links)
        ? links.filter((x) => x.name && (x.direct_asset_url || x.url)).map((x) => ({ name: x.name, url: x.direct_asset_url || x.url, size: 0, sha256: null }))
        : (r.assets || []).filter((x) => x.name && x.browser_download_url).map((x) => {
            const d = typeof x.digest === "string" && x.digest.startsWith("sha256:") ? x.digest.slice(7).toLowerCase() : null;
            return { name: x.name, url: x.browser_download_url, size: x.size || 0, sha256: d && /^[0-9a-f]{64}$/.test(d) ? d : null };
          });
      const notes = String(r.body ?? r.description ?? "").trim().slice(0, 600);
      return { tag, channel, published: r.published_at ?? r.released_at ?? "", assets, notes };
    });
}

/** `managed::version_key`: (major, minor, patch, not a prerelease, prerelease text). */
function versionKey(tag) {
  const t = tag.trim().replace(/^[vV]+/, "");
  const dash = t.indexOf("-");
  const [core, pre] = dash >= 0 ? [t.slice(0, dash), t.slice(dash + 1)] : [t.split("+")[0], null];
  const n = core.split(".").map(Number);
  if (n.some((x) => !Number.isInteger(x)) || n.length === 0) return null;
  return [n[0], n[1] ?? 0, n[2] ?? 0, pre === null ? 1 : 0, pre ?? ""];
}
const cmpKey = (a, b) => {
  if (!a || !b) return a ? 1 : b ? -1 : 0;
  for (let i = 0; i < 5; i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
  return 0;
};

/** `pick_installable`: the newest release on the channel (`Auto`: stable, else candidate) with the Windows file, else
 * the newest release of the whole list that has it. */
export function pickInstallable(list, channel, source) {
  const newest = (c) => list.find((r) => r.channel === c);
  const picked = channel === "auto" ? newest("stable") ?? newest("candidate") : newest(channel);
  if (!picked) return null;
  const exact = (r) => {
    const a = pickAsset(r.assets, fill(source.windows_asset, r.tag)) ?? (source.windows_asset_older || []).map((p) => pickAsset(r.assets, fill(p, r.tag))).find(Boolean);
    return a ? [r, a] : null;
  };
  return exact(picked) ?? list.map(exact).find(Boolean) ?? null;
}

/** `verify_release_signature`: P-256 ECDSA (DER, base64; keys as base64 SPKI) or Ed25519 (hex; keys as 64 hex digits). */
export function verifySignature(data, signature, source) {
  const kind = source.signature_kind || "p256-der-base64";
  const text = Buffer.from(signature).toString("utf8").trim();
  for (const key of source.keys || []) {
    try {
      if (kind === "p256-der-base64") {
        const pub = createPublicKey({ key: Buffer.from(key.trim(), "base64"), format: "der", type: "spki" });
        if (verify("sha256", data, { key: pub, dsaEncoding: "der" }, Buffer.from(text, "base64"))) return;
      } else if (kind === "ed25519-hex") {
        const raw = Buffer.from(key.trim(), "hex");
        if (raw.length !== 32) continue;
        const pub = createPublicKey({ key: Buffer.concat([Buffer.from("302a300506032b6570032100", "hex"), raw]), format: "der", type: "spki" });
        if (verify(null, data, pub, Buffer.from(text, "hex"))) return;
      } else throw new Error(`unknown signature kind ${kind}`);
    } catch (e) {
      if (String(e.message).startsWith("unknown signature kind")) throw e;
    }
  }
  throw new Error("the release isn't signed by the project's key");
}

/** `parse_sums`: `<hex>  <name>` or `<hex> *<name>`. */
export function parseSums(text) {
  const out = new Map();
  for (const line of text.split(/\r?\n/)) {
    const m = line.trim().match(/^([0-9a-fA-F]{64})\s+\*?(.+)$/);
    if (m) out.set(m[2].trim(), m[1].toLowerCase());
  }
  return out;
}

/** The license lets a build be passed on (the Rust plan's words), and whether it's copyleft (source kept too). */
export function licenseOf(license) {
  const lower = String(license || "").trim().toLowerCase();
  const allowed = lower !== "" && !["proprietary", "all rights", "unknown", "none", "unlicensed", "no license"].some((w) => lower.includes(w));
  const copyleft = lower.split(/[^a-z0-9]+/).some((p) => ["gpl", "mpl", "eupl", "sa", "osl", "cddl", "epl"].some((w) => p.endsWith(w)));
  return { allowed, copyleft };
}

export async function makePlan(dir, token, log = console.log) {
  const index = JSON.parse(readFileSync(join(dir, "index.json"), "utf8"));
  const headersFor = (url) => {
    const h = { "user-agent": "catridge-backup", accept: "application/json" };
    if (token && new URL(url).host === "api.github.com") Object.assign(h, { authorization: `Bearer ${token}`, accept: "application/vnd.github+json" });
    return h;
  };
  const get = async (url, max) => {
    const r = await fetch(url, { headers: headersFor(url), signal: AbortSignal.timeout(60_000) });
    if (!r.ok) throw new Error(`${new URL(url).host} answered ${r.status}`);
    const b = Buffer.from(await r.arrayBuffer());
    if (b.length > max) throw new Error(`${url} is larger than expected`);
    return b;
  };
  const plan = { catalog: [], projects: {}, skipped: [] };
  for (const e of index.recomps) {
    const id = e.id;
    plan.catalog.push(id);
    const skip = (reason) => {
      plan.skipped.push({ id, reason });
      log(`SKIPPED ${id}: ${reason}`);
    };
    let c;
    try {
      c = readPlugin(readFileSync(join(dir, e.file), "utf8"));
    } catch (err) {
      skip(`plugin not read: ${err.message}`);
      continue;
    }
    const src = c.releases || {};
    const { allowed, copyleft } = licenseOf(c.license);
    if (!allowed) {
      skip(`license "${c.license ?? ""}" doesn't say builds may be passed on`);
      continue;
    }
    if ((src.kind || "github") !== "github" && src.kind !== "gitlab") {
      skip(`release source "${src.kind}" is read by Catridge's plugin hooks, not here`);
      continue;
    }
    let list = [];
    try {
      for (let page = 1; page <= PAGES; page++) {
        const sep = src.api.includes("?") ? "&" : "?";
        const got = parseReleases(JSON.parse((await get(`${src.api}${sep}limit=${PAGE}&per_page=${PAGE}&page=${page}`, 32 * 1024 * 1024)).toString("utf8")), src);
        list.push(...got);
        if (got.length < PAGE || list.some((r) => r.channel === "stable")) break;
      }
    } catch (err) {
      skip(`releases not read: ${err.message}`);
      continue;
    }
    if (c.one_channel) list = list.filter((r) => r.channel === "stable").sort((a, b) => cmpKey(versionKey(b.tag), versionKey(a.tag)));
    const found = pickInstallable(list, "auto", src) ?? pickInstallable(list, "nightly", src);
    if (!found) {
      skip("no installable Windows release");
      continue;
    }
    const [release, asset] = found;
    let sha;
    try {
      const find = (name) => {
        const a = release.assets.find((x) => x.name === name);
        if (!a) throw new Error(`${name} not in ${release.tag}`);
        return a;
      };
      const pin = Object.entries(src.pins || {}).find(([n]) => n.toLowerCase() === asset.name.toLowerCase())?.[1]?.toLowerCase();
      if (src.trust === "signed-sums") {
        const sums = await get(find(src.sums).url, 64 * 1024);
        verifySignature(sums, await get(find(src.signature).url, 4096), src);
        sha = parseSums(sums.toString("utf8")).get(asset.name);
        if (!sha) throw new Error(`${asset.name} isn't in the signed checksums`);
      } else if (src.trust === "sums") {
        sha = parseSums((await get(find(src.sums).url, 256 * 1024)).toString("utf8")).get(asset.name);
        if (!sha) throw new Error(`${asset.name} isn't in ${src.sums}`);
      } else if (src.trust === "github-digest" || src.trust === "sha256") {
        if (pin && asset.sha256 && pin !== asset.sha256) throw new Error("the source's checksum and the one written for it don't match");
        sha = pin ?? asset.sha256;
        if (!sha) throw new Error(`no SHA-256 for ${asset.name}`);
      } else throw new Error(`unknown trust kind ${src.trust}`);
    } catch (err) {
      skip(`${asset.name} not checkable: ${err.message}`);
      continue;
    }
    const files = [{ name: asset.name, url: asset.url, size: asset.size, sha256: sha, kind: "build" }];
    for (const extra of [src.sums, src.signature].filter(Boolean)) {
      const a = release.assets.find((x) => x.name === extra);
      if (a) files.push({ name: a.name, url: a.url, size: a.size, sha256: a.sha256, kind: "build" });
    }
    const repo = src.api.match(/^https:\/\/api\.github\.com\/repos\/([^/]+\/[^/]+)\/releases/)?.[1];
    // Forgejo/Gitea: `https://host/api/v1/repos/<owner>/<repo>/releases` -> `https://host/<owner>/<repo>/archive/<tag>.zip`.
    const gitea = src.api.match(/^(https:\/\/[^/]+)\/api\/v1\/repos\/([^/]+\/[^/?]+)\/releases/);
    const sourceUrl = repo ? `https://api.github.com/repos/${repo}/zipball/${release.tag}` : gitea ? `${gitea[1]}/${gitea[2]}/archive/${encodeURIComponent(release.tag)}.zip` : null;
    if (sourceUrl && copyleft) files.push({ name: `source-${release.tag}.zip`, url: sourceUrl, size: 0, sha256: null, kind: "source" });
    log(`${id.padEnd(28)} ${release.tag} ${asset.name} (${files.length} files)`);
    plan.projects[id] = {
      tag: release.tag, channel: release.channel, published: release.published, notes: release.notes,
      license: String(c.license).trim(), upstream: c.homepage, asset: asset.name, max_bytes: src.max_bytes || 0, files,
    };
  }
  return plan;
}
