import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { YAML_LIMITS, checkYaml } from '../src/lib/yaml-check.ts';

const codes = (text: string) => checkYaml(text).issues.map((i) => i.code);
const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');

test('有效：最小配置通过语法检查且没有警告', () => {
  const r = checkYaml(fixture('valid-minimal.yaml'));
  assert.equal(r.syntaxOk, true);
  assert.deepEqual(r.issues.filter((i) => i.level !== 'hint'), []);
  assert.equal(r.summary?.rules, 1);
  assert.deepEqual(r.summary?.topKeys.slice(0, 2), ['mixed-port', 'allow-lan']);
});

test('有效：锚点、别名与合并键', () => {
  const r = checkYaml(fixture('valid-anchors.yaml'));
  assert.equal(r.syntaxOk, true);
  assert.equal(r.summary?.proxyProviders, 2);
  // 自定义的锚点载体键会得到“未收录字段”提示，而不是错误
  assert.ok(r.issues.some((i) => i.code === 'UNKNOWN_TOP_KEY' && i.level === 'hint'));
});

test('无效：Tab 缩进，并给出行号', () => {
  const r = checkYaml(fixture('invalid-tab-indent.yaml'));
  assert.equal(r.syntaxOk, false);
  const err = r.issues.find((i) => i.level === 'error')!;
  assert.ok(err.line && err.line >= 2, '应给出出错行号');
  assert.equal(r.summary, undefined);
});

test('无效：重复键', () => {
  const r = checkYaml(fixture('invalid-duplicate-key.yaml'));
  assert.equal(r.syntaxOk, false);
  assert.ok(r.issues.some((i) => i.code === 'DUPLICATE_KEY' && i.line === 3));
});

test('无效：缩进错位与未闭合的引号', () => {
  assert.equal(checkYaml(fixture('invalid-bad-indent.yaml')).syntaxOk, false);
  assert.equal(checkYaml('secret: "abc\nmode: rule\n').syntaxOk, false);
});

test('边界：空输入、仅注释、顶层不是映射、多文档', () => {
  assert.deepEqual(codes(''), ['EMPTY']);
  assert.deepEqual(codes('   \n\n'), ['EMPTY']);
  assert.ok(codes('- a\n- b\n').includes('ROOT_NOT_MAP'));
  assert.deepEqual(codes('# 只有注释\n'), ['EMPTY']);
  const multi = checkYaml('mode: rule\n---\nmode: direct\n');
  assert.equal(multi.syntaxOk, true);
  assert.ok(multi.issues.some((i) => i.code === 'MULTIPLE_DOCS'));
});

test('安全：超出大小上限时不解析', () => {
  const big = 'a: ' + 'x'.repeat(YAML_LIMITS.maxBytes);
  const r = checkYaml(big);
  assert.equal(r.syntaxOk, false);
  assert.deepEqual(r.issues.map((i) => i.code), ['TOO_LARGE']);
});

test('安全：别名炸弹被别名展开上限拦下', () => {
  const r = checkYaml(fixture('edge-alias-bomb.yaml'));
  assert.equal(r.syntaxOk, false);
  assert.ok(r.issues.some((i) => i.code === 'ALIAS_LIMIT'));
});

test('安全：自定义标签不会被执行或实例化，只给出警告', () => {
  const r = checkYaml(fixture('edge-custom-tag.yaml'));
  assert.equal(r.syntaxOk, true);
  assert.ok(r.issues.some((i) => i.code === 'TAG_RESOLVE_FAILED' && i.level === 'warning'));
});

test('字段提示：LAN 暴露、控制端点暴露与缺少 secret、跳过证书校验', () => {
  const c = codes(fixture('hints-unsafe.yaml'));
  for (const expected of ['ALLOW_LAN', 'CONTROLLER_EXPOSED', 'CONTROLLER_NO_SECRET', 'SKIP_CERT_VERIFY', 'DNS_LISTEN_EXPOSED', 'DNS_DEFAULT_NAMESERVER', 'TUN_ENABLED']) {
    assert.ok(c.includes(expected), `缺少提示 ${expected}`);
  }
});

test('字段提示：回环地址上的控制端点配了 secret 时不报警', () => {
  const c = codes('external-controller: 127.0.0.1:9090\nsecret: "<改成你自己的随机字符串>"\nrules:\n  - MATCH,DIRECT\n');
  assert.ok(!c.includes('CONTROLLER_EXPOSED'));
  assert.ok(!c.includes('CONTROLLER_NO_SECRET'));
});

test('引用关系：未知策略、未知集合、未知组成员、重复名称、MATCH 位置', () => {
  const r = checkYaml(fixture('hints-references.yaml'));
  assert.equal(r.syntaxOk, true);
  const c = r.issues.map((i) => i.code);
  for (const expected of [
    'RULE_UNKNOWN_POLICY',
    'RULE_UNKNOWN_SET',
    'GROUP_UNKNOWN_MEMBER',
    'GROUP_UNKNOWN_PROVIDER',
    'DUPLICATE_NAME',
    'MATCH_NOT_LAST',
    'RULE_SET_UNUSED',
    'RULE_INCOMPLETE',
  ]) {
    assert.ok(c.includes(expected), `缺少提示 ${expected}`);
  }
  const unknownPolicy = r.issues.find((i) => i.code === 'RULE_UNKNOWN_POLICY')!;
  assert.ok(unknownPolicy.line, '引用问题应带行号');
});

test('回归：仓库内全部模板都能通过语法检查，且没有 error', () => {
  const dir = new URL('../templates/', import.meta.url);
  const files = readdirSync(dir).filter((f) => f.endsWith('.yaml'));
  assert.ok(files.length >= 7);
  for (const f of files) {
    const r = checkYaml(readFileSync(new URL(f, dir), 'utf8'));
    assert.equal(r.syntaxOk, true, `${f} 语法检查未通过`);
    assert.deepEqual(r.issues.filter((i) => i.level === 'error'), [], f);
  }
});

test('错误处理：输出信息不回显 secret 的值', () => {
  const r = checkYaml('external-controller: 0.0.0.0:9090\nsecret: "TOP-SECRET-VALUE"\nallow-lan: true\n');
  assert.ok(!JSON.stringify(r).includes('TOP-SECRET-VALUE'));
});
