#!/usr/bin/env node
/**
 * 生成社交分享图与应用图标（PNG）。图形全部由本文件里的 SVG 代码绘制，不使用任何第三方素材。
 *
 * 输出：public/og.png（1200×630）、public/icon-512.png、public/icon-180.png
 * 用法：npm run og
 *
 * 文字渲染依赖本机已安装的中文字体，不同机器生成的结果可能略有差异，
 * 因此生成后的 PNG 已提交到仓库，Cloudflare 构建时不会重新生成。只有修改了下面的设计才需要重跑。
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public');
const FONT = `'Microsoft YaHei', 'PingFang SC', 'Noto Sans CJK SC', 'Source Han Sans SC', sans-serif`;
const MONO = `Consolas, 'Cascadia Code', 'SF Mono', Menlo, monospace`;

const mark = (x, y, s) => `
  <g transform="translate(${x} ${y}) scale(${s / 64})">
    <rect x="2" y="2" width="60" height="60" rx="14" fill="#12313C" stroke="#24505E" stroke-width="2"/>
    <path d="M16 46V20l16 18 16-18v26" fill="none" stroke="#10B981" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="16" cy="46" r="4.5" fill="#5EEAD4"/>
    <circle cx="32" cy="38" r="4.5" fill="#F1F5F9"/>
    <circle cx="48" cy="46" r="4.5" fill="#5EEAD4"/>
  </g>`;

const step = (x, label, sub) => `
  <g transform="translate(${x} 430)">
    <rect width="188" height="96" rx="14" fill="#12313C" stroke="#24505E" stroke-width="2"/>
    <text x="94" y="42" text-anchor="middle" font-family="${FONT}" font-size="26" font-weight="700" fill="#E6F1F0">${label}</text>
    <text x="94" y="74" text-anchor="middle" font-family="${MONO}" font-size="17" fill="#5EEAD4">${sub}</text>
  </g>`;

const arrow = (x) => `<path d="M${x} 478h30m-10-9 10 9-10 9" fill="none" stroke="#10B981" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;

const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="g1" cx="82%" cy="12%" r="60%"><stop offset="0" stop-color="#10B981" stop-opacity=".30"/><stop offset="1" stop-color="#10B981" stop-opacity="0"/></radialGradient>
    <pattern id="grid" width="44" height="44" patternUnits="userSpaceOnUse"><path d="M44 0H0V44" fill="none" stroke="#5EEAD4" stroke-opacity=".07"/></pattern>
  </defs>
  <rect width="1200" height="630" fill="#0B1820"/>
  <rect width="1200" height="630" fill="url(#grid)"/>
  <rect width="1200" height="630" fill="url(#g1)"/>
  ${mark(72, 64, 84)}
  <text x="178" y="100" font-family="${FONT}" font-size="30" font-weight="700" fill="#E6F1F0">Mihomo 中文学习指南</text>
  <text x="178" y="138" font-family="${MONO}" font-size="20" fill="#A8BEC4">mihomo.blog · 独立学习站，非官方</text>
  <text x="72" y="262" font-family="${FONT}" font-size="68" font-weight="700" fill="#F1F5F9">下载、课程与配置实验室</text>
  <text x="72" y="330" font-family="${FONT}" font-size="30" fill="#A8BEC4">内核与客户端选型 · YAML · 规则 · DNS · TUN · 排错</text>
  ${step(72, '应用', 'app')}${arrow(270)}
  ${step(310, '接入', 'mixed-port / tun')}${arrow(508)}
  ${step(548, '规则匹配', 'rules')}${arrow(746)}
  ${step(786, '出口', 'proxy-groups')}
  <text x="1128" y="590" text-anchor="end" font-family="${FONT}" font-size="18" fill="#6B8791">概念示意，非真实流量</text>
</svg>`;

const icon = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
  <rect width="64" height="64" fill="#0B1820"/>${mark(0, 0, 64)}</svg>`;

await mkdir(OUT, { recursive: true });
const jobs = [
  ['og.png', sharp(Buffer.from(og)).png({ compressionLevel: 9, palette: true, quality: 90 })],
  ['icon-512.png', sharp(Buffer.from(icon(512))).png({ compressionLevel: 9 })],
  ['icon-180.png', sharp(Buffer.from(icon(180))).png({ compressionLevel: 9 })],
];
for (const [name, pipeline] of jobs) {
  const buf = await pipeline.toBuffer();
  await writeFile(path.join(OUT, name), buf);
  const meta = await sharp(buf).metadata();
  console.log(`✔ public/${name}  ${meta.width}×${meta.height}  ${(buf.length / 1024).toFixed(1)} KB`);
}
