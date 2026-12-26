/**
 * 逐行差异（实验室“配置差异对比”与单元测试共用）。纯文本比较，不解析、不执行输入内容。
 */

export const DIFF_LIMITS = {
  /** 每一侧最多字符数 */
  maxChars: 600_000,
  /** 每一侧最多行数 */
  maxLines: 6000,
  /** 编辑距离上限；超过后退化为“整块删除 + 整块新增” */
  maxEdit: 1500,
} as const;

export type OpType = 'eq' | 'add' | 'del';

export interface DiffOp {
  type: OpType;
  /** 左侧行号（从 1 开始），新增行没有 */
  a?: number;
  /** 右侧行号（从 1 开始），删除行没有 */
  b?: number;
  text: string;
}

export interface DiffResult {
  ops: DiffOp[];
  added: number;
  removed: number;
  /** 是否因差异过大而退化为整块替换 */
  degraded: boolean;
  /** 输入超出限制时的说明；此时 ops 为空 */
  error?: string;
}

export function splitLines(text: string): string[] {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  if (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines;
}

/** Myers O(ND) 差异算法，只保留每一轮需要的那一段前沿以控制内存。 */
function myers(a: string[], b: string[], maxEdit: number): DiffOp[] | null {
  const n = a.length;
  const m = b.length;
  const max = Math.min(n + m, maxEdit);
  const offset = max + 1;
  let v = new Int32Array(2 * max + 3);
  const trace: Int32Array[] = [];
  let found = -1;

  outer: for (let d = 0; d <= max; d++) {
    trace.push(v.slice(offset - d - 1, offset + d + 2));
    const next = v;
    for (let k = -d; k <= d; k += 2) {
      let x: number;
      if (k === -d || (k !== d && next[offset + k - 1]! < next[offset + k + 1]!)) x = next[offset + k + 1]!;
      else x = next[offset + k - 1]! + 1;
      let y = x - k;
      while (x < n && y < m && a[x] === b[y]) {
        x++;
        y++;
      }
      next[offset + k] = x;
      if (x >= n && y >= m) {
        found = d;
        break outer;
      }
    }
    v = next;
  }
  if (found < 0) return null;

  // 回溯
  const ops: DiffOp[] = [];
  let x = n;
  let y = m;
  for (let d = found; d > 0; d--) {
    const snap = trace[d]!; // 进入第 d 轮之前的前沿，下标 k ∈ [-d-1, d+1]，偏移 d+1
    const at = (k: number) => snap[k + d + 1]!;
    const k = x - y;
    const prevK = k === -d || (k !== d && at(k - 1) < at(k + 1)) ? k + 1 : k - 1;
    const prevX = at(prevK);
    const prevY = prevX - prevK;
    while (x > prevX && y > prevY) {
      ops.push({ type: 'eq', a: x, b: y, text: a[x - 1]! });
      x--;
      y--;
    }
    if (x === prevX) {
      ops.push({ type: 'add', b: y, text: b[y - 1]! });
      y--;
    } else {
      ops.push({ type: 'del', a: x, text: a[x - 1]! });
      x--;
    }
  }
  while (x > 0 && y > 0) {
    ops.push({ type: 'eq', a: x, b: y, text: a[x - 1]! });
    x--;
    y--;
  }
  return ops.reverse();
}

export function diffLines(left: string, right: string): DiffResult {
  if (left.length > DIFF_LIMITS.maxChars || right.length > DIFF_LIMITS.maxChars) {
    return { ops: [], added: 0, removed: 0, degraded: false, error: `单侧内容超过 ${DIFF_LIMITS.maxChars.toLocaleString('en-US')} 个字符，请只粘贴需要比较的片段。` };
  }
  const a = splitLines(left);
  const b = splitLines(right);
  if (a.length > DIFF_LIMITS.maxLines || b.length > DIFF_LIMITS.maxLines) {
    return { ops: [], added: 0, removed: 0, degraded: false, error: `单侧超过 ${DIFF_LIMITS.maxLines} 行，请只粘贴需要比较的片段。` };
  }

  // 去掉公共前后缀，缩小需要计算的范围
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }

  const ops: DiffOp[] = [];
  for (let i = 0; i < start; i++) ops.push({ type: 'eq', a: i + 1, b: i + 1, text: a[i]! });

  const midA = a.slice(start, endA);
  const midB = b.slice(start, endB);
  let degraded = false;
  const mid = myers(midA, midB, DIFF_LIMITS.maxEdit);
  if (mid) {
    for (const op of mid) {
      ops.push({ type: op.type, a: op.a === undefined ? undefined : op.a + start, b: op.b === undefined ? undefined : op.b + start, text: op.text });
    }
  } else {
    degraded = true;
    midA.forEach((text, i) => ops.push({ type: 'del', a: start + i + 1, text }));
    midB.forEach((text, i) => ops.push({ type: 'add', b: start + i + 1, text }));
  }

  for (let i = 0; endA + i < a.length; i++) ops.push({ type: 'eq', a: endA + i + 1, b: endB + i + 1, text: a[endA + i]! });

  return {
    ops,
    added: ops.filter((o) => o.type === 'add').length,
    removed: ops.filter((o) => o.type === 'del').length,
    degraded,
  };
}

/**
 * 按“顶格书写的键”把文本粗分成若干段，用来给出“哪些顶层字段变了”的可读说明。
 * 这是纯文本切分，不做 YAML 解析，所以对语法有误的文本同样适用，但对流式（JSON 风格）写法无效。
 */
export function topLevelBlocks(text: string): Map<string, string> {
  const blocks = new Map<string, string>();
  let current: string | null = null;
  let buf: string[] = [];
  const flush = () => {
    if (current !== null) blocks.set(current, buf.join('\n').replace(/\s+$/g, ''));
  };
  for (const line of splitLines(text)) {
    const m = /^(?:"([^"]+)"|'([^']+)'|([A-Za-z0-9_.-]+))\s*:(?:\s|$)/.exec(line);
    if (m) {
      flush();
      current = (m[1] ?? m[2] ?? m[3])!;
      buf = [line];
    } else if (current !== null) {
      if (/^\s*(#.*)?$/.test(line)) continue; // 空行与注释不计入内容比较
      buf.push(line);
    }
  }
  flush();
  return blocks;
}

export interface KeyChanges {
  added: string[];
  removed: string[];
  changed: string[];
  unchanged: number;
}

export function changedTopKeys(left: string, right: string): KeyChanges {
  const a = topLevelBlocks(left);
  const b = topLevelBlocks(right);
  const added: string[] = [];
  const removed: string[] = [];
  const changed: string[] = [];
  let unchanged = 0;
  for (const [k, val] of b) {
    if (!a.has(k)) added.push(k);
    else if (a.get(k) !== val) changed.push(k);
    else unchanged += 1;
  }
  for (const k of a.keys()) if (!b.has(k)) removed.push(k);
  return { added, removed, changed, unchanged };
}

const SENSITIVE_KEY = /^\s*-?\s*["']?(password|passwd|secret|uuid|token|private-key|pre-shared-key|psk|auth|auth-str|username|url|server)["']?\s*:\s*\S/i;

/** 统计疑似包含凭据或服务器地址的行数，只返回数量，不返回内容。 */
export function countSensitiveLines(text: string): number {
  let n = 0;
  for (const line of splitLines(text)) {
    if (!SENSITIVE_KEY.test(line)) continue;
    const value = line.slice(line.indexOf(':') + 1).trim().replace(/^["']|["']$/g, '');
    // 占位符与文档保留地址不算
    if (value.startsWith('<') || /example\.(com|org|net)|^192\.0\.2\.|^198\.51\.100\.|^203\.0\.113\.|^127\.0\.0\.1/.test(value)) continue;
    n += 1;
  }
  return n;
}
