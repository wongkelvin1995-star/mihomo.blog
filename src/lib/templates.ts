import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import kernelChecks from '../../data/kernel-checks.json';
import manifest from '../../templates/manifest.json';

export interface TemplateInfo {
  file: string;
  title: string;
  category: string;
  kind: 'local-demo' | 'placeholder';
  purpose: string;
  requiredFields: string[];
  impact: string;
  expected: string;
  rollback: string;
  sources: string[];
  related: string[];
  changelog: { date: string; change: string }[];
  /** 文件原文（页面展示与下载端点使用同一份） */
  content: string;
  sha256: string;
  /** 内核 -t 检查记录；只有记录的哈希与当前文件一致且通过时才有值 */
  kernelCheck?: { version: string; checkedAt: string };
  bytes: number;
  lines: number;
}

export const TEMPLATE_APPLIES = manifest.appliesTo;

// 以项目根目录为基准：构建后的代码不在 src/ 下，不能用 import.meta.url 定位
const dir = pathToFileURL(path.join(process.cwd(), 'templates') + path.sep);

/** 模板文件是唯一数据源：页面上显示的代码、可下载的文件与校验脚本读取的是同一份内容。 */
export async function loadTemplates(): Promise<TemplateInfo[]> {
  const out: TemplateInfo[] = [];
  for (const t of manifest.templates) {
    const raw = await readFile(new URL(t.file, dir), 'utf8');
    const content = raw.replace(/\r\n/g, '\n');
    const sha256 = createHash('sha256').update(content, 'utf8').digest('hex');
    const checked = kernelChecks.templates.some((k) => k.file === t.file && k.sha256 === sha256 && k.result === 'pass');
    out.push({
      ...(t as Omit<TemplateInfo, 'content' | 'sha256' | 'kernelCheck' | 'bytes' | 'lines'>),
      content,
      sha256,
      kernelCheck: checked ? { version: kernelChecks.kernel.version, checkedAt: kernelChecks.checkedAt } : undefined,
      bytes: Buffer.byteLength(content, 'utf8'),
      lines: content.split('\n').length - 1,
    });
  }
  return out;
}
