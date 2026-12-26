#!/usr/bin/env node
/**
 * 抓取上游公开的 GitHub Release 元数据，生成 data/releases.json。
 *
 * - 只读取 API 元数据（tag、日期、资产名、大小、digest），不下载任何二进制。
 * - 校验 owner/repo 是否仍与预期一致（仓库迁移或改名会被标记，不会静默接受）。
 * - 校验每个资产下载地址是否位于 https://github.com/<repo>/releases/download/<tag>/ 之下。
 * - 某个项目请求失败或被限速时，保留上一次快照并标记 stale；首次失败则只留发行页链接。
 * - 内容没有变化时不改写文件，避免无意义的 lastmod 变动。
 *
 * 用法：
 *   node scripts/update-releases.mjs            抓取并写入
 *   node scripts/update-releases.mjs --dry-run  只打印结果，不写文件
 * 可选环境变量 GITHUB_TOKEN：用于提高 API 限额（CI 中使用），脚本不会把它写入任何文件。
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'data', 'releases.json');
const CHANGES = path.join(ROOT, 'data', 'release-changes.json');
const DRY = process.argv.includes('--dry-run');

const PROJECTS = [
  { projectId: 'mihomo', repo: 'MetaCubeX/mihomo', sourceId: 'mihomo-release-stable', kind: 'kernel', alphaTag: 'Prerelease-Alpha' },
  { projectId: 'clash-verge-rev', repo: 'clash-verge-rev/clash-verge-rev', sourceId: 'verge-rev', kind: 'client' },
  { projectId: 'clash-party', repo: 'mihomo-party-org/clash-party', sourceId: 'clash-party', kind: 'client' },
  { projectId: 'cmfa', repo: 'MetaCubeX/ClashMetaForAndroid', sourceId: 'cmfa', kind: 'client' },
  { projectId: 'metacubexd', repo: 'MetaCubeX/metacubexd', sourceId: 'metacubexd', kind: 'dashboard' },
];

const HEADERS = {
  'User-Agent': 'release-metadata-check',
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
};

async function api(pathname) {
  const res = await fetch(`https://api.github.com${pathname}`, { headers: HEADERS, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) {
    const remaining = res.headers.get('x-ratelimit-remaining');
    throw new Error(`HTTP ${res.status} ${pathname}${remaining === '0' ? '（API 限额已用尽）' : ''}`);
  }
  return res.json();
}

// ---------- 资产文件名解析 ----------

const KERNEL_ARCHES = [
  'arm64-v8', 'amd64', '386', 'arm64', 'armv5', 'armv6', 'armv7', 'loong64',
  'mips64le', 'mips64', 'mipsle', 'mips', 'ppc64le', 'riscv64', 's390x',
];
const KERNEL_EXTS = ['pkg.tar.zst', 'zip', 'gz', 'deb', 'rpm'];

/** mihomo-<os>-<arch>[-<variant>]-<version>.<ext> */
export function parseKernelAsset(name, version) {
  const ext = KERNEL_EXTS.find((e) => name.endsWith(`.${e}`));
  if (!ext || !name.startsWith('mihomo-')) return null;
  const core = name.slice('mihomo-'.length, -(ext.length + 1));
  const suffix = `-${version}`;
  if (!core.endsWith(suffix)) return null;
  const body = core.slice(0, -suffix.length); // <os>-<arch>[-<variant>]
  const dash = body.indexOf('-');
  if (dash < 0) return null;
  const platform = body.slice(0, dash);
  const rest = body.slice(dash + 1);
  const arch = KERNEL_ARCHES.find((a) => rest === a || rest.startsWith(`${a}-`));
  if (!arch) return null;
  const variant = rest.length > arch.length ? rest.slice(arch.length + 1) : '';
  return { platform, arch: arch === 'arm64-v8' ? 'arm64' : arch, archLabel: arch, variant, packageType: ext };
}

const CLIENT_SKIP = /(\.sig|\.sha256|\.blockmap|\.yml|\.json|SHA256SUMS)$/i;

function parseClientAsset(projectId, name) {
  if (CLIENT_SKIP.test(name)) return null;
  const lower = name.toLowerCase();
  // Clash Party 同时发布 mihomo-party-* 与 clash-party-* 两套同内容文件名，只保留现名
  if (projectId === 'clash-party' && lower.startsWith('mihomo-party-')) return null;
  if (projectId === 'metacubexd' && (lower === 'compressed-dist.tgz' || !/\d+\.\d+\.\d+/.test(name))) return null;

  let platform = 'other';
  if (/\.apk$/.test(lower)) platform = 'android';
  else if (/(setup\.exe|\.exe|portable\.7z|\.msi)$/.test(lower) || /windows|win7|-win[-.]/.test(lower)) platform = 'windows';
  else if (/(\.dmg|\.pkg|\.app\.tar\.gz)$/.test(lower) || /macos|catalina|-mac-/.test(lower)) platform = 'darwin';
  else if (/(\.deb|\.rpm|\.appimage|\.pacman|\.pkg\.tar\.zst|\.tar\.gz)$/.test(lower)) platform = 'linux';
  if (/\.zip$/.test(lower) && /-mac-/.test(lower)) platform = 'darwin';

  let arch = 'universal';
  if (/arm64-v8a/.test(lower)) arch = 'arm64';
  else if (/armeabi-v7a|armhf|armhfp|armv7/.test(lower)) arch = 'armv7';
  else if (/x86_64|amd64|x64/.test(lower)) arch = 'amd64';
  else if (/aarch64|arm64/.test(lower)) arch = 'arm64';
  else if (/ia32|i386|[-_]x86[-_.]/.test(lower)) arch = '386';

  const packageType =
    ['.pkg.tar.zst', '.app.tar.gz', '.tar.gz', '.AppImage', '.pacman', '.dmg', '.pkg', '.deb', '.rpm', '.apk', '.exe', '.7z', '.zip']
      .find((e) => lower.endsWith(e.toLowerCase()))
      ?.slice(1) ?? 'other';

  let variant = '';
  if (/fixed_webview2/.test(lower)) variant = '内置 WebView2';
  else if (/win7/.test(lower)) variant = 'Windows 7/8 版';
  else if (/catalina/.test(lower)) variant = 'macOS 10.15 版';
  else if (/portable/.test(lower)) variant = '便携版';
  else if (/universal/.test(lower)) variant = '通用（全部架构）';
  if (/\.app\.tar\.gz$/.test(lower)) variant = '应用内更新包';
  return { platform, arch, variant, packageType };
}

function toAsset(raw, parsed, repo, tag) {
  const expectedPrefix = `https://github.com/${repo}/releases/download/${encodeURIComponent(tag)}/`;
  const url = raw.browser_download_url;
  const urlOk = typeof url === 'string' && url.toLowerCase().startsWith(expectedPrefix.toLowerCase());
  const sha256 = typeof raw.digest === 'string' && raw.digest.startsWith('sha256:') ? raw.digest.slice(7) : null;
  return {
    assetName: raw.name,
    ...parsed,
    downloadUrl: urlOk ? url : null,
    size: raw.size ?? null,
    sha256,
    checksumSource: sha256 ? 'GitHub API digest 字段' : null,
  };
}

function sortAssets(a, b) {
  return (
    a.platform.localeCompare(b.platform) ||
    a.arch.localeCompare(b.arch) ||
    a.packageType.localeCompare(b.packageType) ||
    a.variant.localeCompare(b.variant) ||
    a.assetName.localeCompare(b.assetName)
  );
}

// ---------- 单个项目 ----------

async function fetchProject(p, today) {
  const repoInfo = await api(`/repos/${p.repo}`);
  const actual = repoInfo.full_name;
  if (actual.toLowerCase() !== p.repo.toLowerCase()) {
    throw new Error(`仓库归属与预期不一致：预期 ${p.repo}，实际 ${actual}。请人工核对后再更新脚本。`);
  }
  const releases = await api(`/repos/${p.repo}/releases?per_page=12`);
  const stables = releases
    .filter((r) => !r.draft && !r.prerelease)
    .sort((a, b) => new Date(b.published_at) - new Date(a.published_at));
  if (stables.length === 0) throw new Error('未找到非预发布版本');
  const latest = stables[0];
  const version = latest.tag_name;

  const assets = [];
  const otherAssets = [];
  for (const raw of latest.assets ?? []) {
    const parsed = p.kind === 'kernel' ? parseKernelAsset(raw.name, version) : parseClientAsset(p.projectId, raw.name);
    if (!parsed) {
      otherAssets.push(raw.name);
      continue;
    }
    assets.push(toAsset(raw, parsed, p.repo, version));
  }
  assets.sort(sortAssets);

  const project = {
    projectId: p.projectId,
    kind: p.kind,
    repoUrl: `https://github.com/${p.repo}`,
    sourceId: p.sourceId,
    checkedAt: today,
    stale: false,
    stable: {
      releaseChannel: 'stable',
      version,
      releaseDate: latest.published_at.slice(0, 10),
      releaseUrl: latest.html_url,
      assetCount: assets.length,
      assets,
      otherAssets: otherAssets.sort(),
    },
    history: stables.slice(0, 6).map((r) => ({
      version: r.tag_name,
      releaseDate: r.published_at.slice(0, 10),
      releaseUrl: r.html_url,
    })),
  };

  if (p.alphaTag) {
    const alpha = releases.find((r) => r.tag_name === p.alphaTag);
    if (alpha) {
      const names = (alpha.assets ?? []).map((a) => a.name);
      const commit = names.map((n) => /alpha-([0-9a-f]{7,})/.exec(n)?.[1]).find(Boolean) ?? null;
      const updated = (alpha.assets ?? []).map((a) => a.updated_at).sort().at(-1) ?? null;
      project.alpha = {
        releaseChannel: 'alpha',
        tag: alpha.tag_name,
        releaseUrl: alpha.html_url,
        snapshotCommit: commit,
        assetsUpdatedAt: updated ? updated.slice(0, 10) : null,
        assetCount: names.length,
        hasChecksumsFile: names.includes('checksums.txt'),
        note: '滚动预发布：只保留最新一次构建，文件名随每次构建变化，因此不记录单个资产链接。',
      };
    }
  }
  return project;
}

// ---------- 主流程 ----------

function comparable(data) {
  const clone = structuredClone(data);
  delete clone.fetchedAt;
  for (const p of Object.values(clone.projects ?? {})) {
    delete p.checkedAt;
    if (p.alpha) {
      // Alpha 每次提交都会变，不把它当作“内容变化”
      delete p.alpha.snapshotCommit;
      delete p.alpha.assetsUpdatedAt;
      delete p.alpha.assetCount;
    }
  }
  return JSON.stringify(clone);
}

async function main() {
  const today = new Date().toISOString().slice(0, 10);
  const previous = existsSync(OUT) ? JSON.parse(await readFile(OUT, 'utf8')) : { projects: {} };
  const next = {
    generatedBy: 'scripts/update-releases.mjs',
    note: '数据来自 GitHub REST API 的公开发行元数据；本脚本不下载、不运行任何二进制。sha256 取自 API 的 digest 字段。',
    fetchedAt: new Date().toISOString(),
    projects: {},
  };
  const changes = [];
  let failures = 0;

  for (const p of PROJECTS) {
    try {
      const project = await fetchProject(p, today);
      next.projects[p.projectId] = project;
      const before = previous.projects?.[p.projectId]?.stable?.version;
      if (before && before !== project.stable.version) {
        changes.push({ date: today, projectId: p.projectId, from: before, to: project.stable.version, releaseUrl: project.stable.releaseUrl });
      }
      const bad = project.stable.assets.filter((a) => !a.downloadUrl).length;
      console.log(
        `✔ ${p.projectId}: ${project.stable.version}（${project.stable.releaseDate}），${project.stable.assetCount} 个资产` +
          (bad ? `，其中 ${bad} 个下载地址未通过校验` : ''),
      );
    } catch (err) {
      failures += 1;
      const old = previous.projects?.[p.projectId];
      if (old) {
        next.projects[p.projectId] = { ...old, stale: true, lastError: String(err.message ?? err), lastErrorAt: today };
        console.warn(`✖ ${p.projectId}: ${err.message} —— 保留 ${old.checkedAt} 的快照`);
      } else {
        next.projects[p.projectId] = {
          projectId: p.projectId,
          kind: p.kind,
          repoUrl: `https://github.com/${p.repo}`,
          sourceId: p.sourceId,
          unavailable: true,
          lastError: String(err.message ?? err),
          lastErrorAt: today,
          releasesUrl: `https://github.com/${p.repo}/releases`,
        };
        console.warn(`✖ ${p.projectId}: ${err.message} —— 无历史快照，只保留发行页链接`);
      }
    }
  }

  const changed = comparable(previous) !== comparable(next);
  if (DRY) {
    console.log(`\n--dry-run：${changed ? '内容有变化' : '内容无变化'}，未写入文件。`);
    return failures ? 1 : 0;
  }
  if (!changed && existsSync(OUT)) {
    console.log('\n发行数据无变化，未改写 data/releases.json。');
    return failures ? 1 : 0;
  }
  await mkdir(path.dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(next, null, 2) + '\n', 'utf8');
  console.log(`\n已写入 ${path.relative(ROOT, OUT)}`);
  if (changes.length) {
    const log = existsSync(CHANGES) ? JSON.parse(await readFile(CHANGES, 'utf8')) : [];
    await writeFile(CHANGES, JSON.stringify([...changes, ...log], null, 2) + '\n', 'utf8');
    console.log(`版本变化已追加到 ${path.relative(ROOT, CHANGES)}：`, changes.map((c) => `${c.projectId} ${c.from}→${c.to}`).join('，'));
    console.log('提醒：版本变化后需人工复核相关页面的“适用版本”与 docs/SOURCE-REGISTER.md。');
  }
  return failures ? 1 : 0;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().then(
    (code) => process.exit(code),
    (err) => {
      console.error(err);
      process.exit(2);
    },
  );
}
