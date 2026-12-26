import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DIFF_LIMITS, changedTopKeys, countSensitiveLines, diffLines, splitLines, topLevelBlocks } from '../src/lib/diff.ts';

/** 把差异结果还原成左右两侧文本，用来验证算法没有丢行或错行 */
function rebuild(ops: ReturnType<typeof diffLines>['ops']) {
  const left = ops.filter((o) => o.type !== 'add').map((o) => o.text);
  const right = ops.filter((o) => o.type !== 'del').map((o) => o.text);
  return { left, right };
}

test('相同文本没有差异', () => {
  const r = diffLines('a\nb\nc\n', 'a\nb\nc\n');
  assert.equal(r.added, 0);
  assert.equal(r.removed, 0);
  assert.equal(r.ops.length, 3);
  assert.ok(r.ops.every((o) => o.type === 'eq'));
});

test('新增、删除与修改', () => {
  const a = 'mixed-port: 7890\nallow-lan: false\nmode: rule\n';
  const b = 'mixed-port: 7891\nallow-lan: false\nmode: rule\nlog-level: info\n';
  const r = diffLines(a, b);
  assert.equal(r.removed, 1);
  assert.equal(r.added, 2);
  assert.deepEqual(rebuild(r.ops), { left: splitLines(a), right: splitLines(b) });
  const del = r.ops.find((o) => o.type === 'del')!;
  assert.equal(del.a, 1);
  assert.equal(del.text, 'mixed-port: 7890');
  const lastAdd = r.ops.filter((o) => o.type === 'add').at(-1)!;
  assert.equal(lastAdd.b, 4);
});

test('行号在两侧各自连续', () => {
  const a = ['x', 'a', 'b', 'c', 'y', 'z'].join('\n');
  const b = ['a', 'b', 'q', 'c', 'y', 'w', 'z'].join('\n');
  const r = diffLines(a, b);
  assert.deepEqual(rebuild(r.ops), { left: splitLines(a), right: splitLines(b) });
  const leftNums = r.ops.filter((o) => o.a !== undefined).map((o) => o.a);
  const rightNums = r.ops.filter((o) => o.b !== undefined).map((o) => o.b);
  assert.deepEqual(leftNums, [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(rightNums, [1, 2, 3, 4, 5, 6, 7]);
});

test('一侧为空', () => {
  assert.equal(diffLines('', 'a\nb').added, 2);
  assert.equal(diffLines('a\nb', '').removed, 2);
  assert.equal(diffLines('', '').ops.length, 0);
});

test('换行符差异（CRLF 与 LF）不算内容差异', () => {
  const r = diffLines('a\r\nb\r\n', 'a\nb\n');
  assert.equal(r.added + r.removed, 0);
});

test('随机文本往返一致', () => {
  let seed = 42;
  const rand = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let round = 0; round < 40; round++) {
    const a = Array.from({ length: Math.floor(rand() * 60) }, () => `line-${Math.floor(rand() * 12)}`);
    const b = a.filter(() => rand() > 0.25).flatMap((l) => (rand() > 0.8 ? [l, `new-${Math.floor(rand() * 9)}`] : [l]));
    const r = diffLines(a.join('\n'), b.join('\n'));
    assert.equal(r.degraded, false);
    assert.deepEqual(rebuild(r.ops), { left: a, right: b });
  }
});

test('差异过大时退化为整块替换，仍然完整', () => {
  const a = Array.from({ length: 1200 }, (_, i) => `a${i}`).join('\n');
  const b = Array.from({ length: 1200 }, (_, i) => `b${i}`).join('\n');
  const r = diffLines(a, b);
  assert.equal(r.degraded, true);
  assert.equal(r.removed, 1200);
  assert.equal(r.added, 1200);
});

test('超出行数或字符上限时拒绝处理', () => {
  const big = Array.from({ length: DIFF_LIMITS.maxLines + 1 }, () => 'x').join('\n');
  assert.ok(diffLines(big, 'x').error);
  assert.ok(diffLines('x'.repeat(DIFF_LIMITS.maxChars + 1), 'x').error);
});

test('顶层字段切分与变化说明', () => {
  const a = 'mixed-port: 7890\nallow-lan: false\ndns:\n  enable: false\nrules:\n  - MATCH,DIRECT\n';
  const b = 'mixed-port: 7890\nallow-lan: true\n\n# 注释不算变化\ndns:\n  enable: false\ntun:\n  enable: true\n';
  assert.deepEqual([...topLevelBlocks(a).keys()], ['mixed-port', 'allow-lan', 'dns', 'rules']);
  const c = changedTopKeys(a, b);
  assert.deepEqual(c.changed, ['allow-lan']);
  assert.deepEqual(c.added, ['tun']);
  assert.deepEqual(c.removed, ['rules']);
  assert.equal(c.unchanged, 2);
});

test('疑似凭据行只计数：占位符与文档保留地址不算', () => {
  const text = [
    'proxies:',
    '  - name: "示例"',
    '    server: 192.0.2.10',
    '    password: "<你的密码>"',
    '    uuid: 00000000-aaaa-bbbb-cccc-000000000000',
    'secret: "s3cr3t-value"',
    'url: "https://sub.invalid/api?token=abc"',
  ].join('\n');
  assert.equal(countSensitiveLines(text), 3);
});
