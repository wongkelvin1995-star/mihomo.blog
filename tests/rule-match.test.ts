import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAX_RULES, normalizeHost, parseRules, simulate } from '../src/lib/rule-match.ts';

const SAMPLE = `rules:
  - DOMAIN,ads.example.com,REJECT
  - DOMAIN-SUFFIX,example.com,演示出口   # 行尾注释
  - DOMAIN-KEYWORD,tracker,REJECT
  - IP-CIDR,192.0.2.0/24,DIRECT,no-resolve
  - MATCH,DIRECT
`;

const run = (rulesText: string, host: string) => {
  const { rules } = parseRules(rulesText);
  const h = normalizeHost(host);
  assert.ok(h.ok, h.message);
  return simulate(rules, h.host);
};

test('解析：跳过 rules: 行、去掉列表符号与行尾注释', () => {
  const { rules, truncated } = parseRules(SAMPLE);
  assert.equal(truncated, false);
  assert.equal(rules.length, 5);
  assert.deepEqual(
    rules.map((r) => [r.type, r.payload, r.policy, r.status]),
    [
      ['DOMAIN', 'ads.example.com', 'REJECT', 'simulated'],
      ['DOMAIN-SUFFIX', 'example.com', '演示出口', 'simulated'],
      ['DOMAIN-KEYWORD', 'tracker', 'REJECT', 'simulated'],
      ['IP-CIDR', '192.0.2.0/24', 'DIRECT', 'unsupported'],
      ['MATCH', '', 'DIRECT', 'simulated'],
    ],
  );
  assert.deepEqual(rules[3]!.params, ['no-resolve']);
  assert.equal(rules[0]!.line, 2);
});

test('DOMAIN 只匹配完整域名', () => {
  assert.equal(run(SAMPLE, 'ads.example.com').hit?.type, 'DOMAIN');
  assert.equal(run(SAMPLE, 'x.ads.example.com').hit?.type, 'DOMAIN-SUFFIX');
});

test('DOMAIN-SUFFIX 匹配根域与子域，不匹配仅仅字符串结尾相同的域名', () => {
  assert.equal(run(SAMPLE, 'example.com').hit?.type, 'DOMAIN-SUFFIX');
  assert.equal(run(SAMPLE, 'www.example.com').hit?.type, 'DOMAIN-SUFFIX');
  assert.equal(run(SAMPLE, 'a.b.example.com').hit?.policy, '演示出口');
  // notexample.com 不是 example.com 的子域：前面三条都不该命中
  const r = run('DOMAIN-SUFFIX,example.com,A\nMATCH,B', 'notexample.com');
  assert.equal(r.hit?.type, 'MATCH');
  assert.equal(r.hit?.policy, 'B');
});

test('DOMAIN-KEYWORD 是子串匹配', () => {
  assert.equal(run(SAMPLE, 'my-tracker.example.net').hit?.type, 'DOMAIN-KEYWORD');
});

test('顺序决定结果：先命中者生效', () => {
  const swapped = `DOMAIN-SUFFIX,example.com,宽规则\nDOMAIN,ads.example.com,REJECT\nMATCH,DIRECT`;
  const r = run(swapped, 'ads.example.com');
  assert.equal(r.hit?.policy, '宽规则');
  assert.deepEqual(
    r.trace.map((s) => s.outcome),
    ['hit', 'not-reached', 'not-reached'],
  );
});

test('域名大小写不敏感（输入与规则内容都转为小写）', () => {
  assert.equal(run('DOMAIN,Ads.Example.COM,REJECT\nMATCH,DIRECT', 'ADS.example.com').hit?.type, 'DOMAIN');
});

test('命中点之前有未模拟的规则时，结果标记为不确定', () => {
  const r = run(SAMPLE, 'unrelated.example.org');
  assert.equal(r.hit?.type, 'MATCH');
  assert.equal(r.uncertain, true);
  assert.equal(r.skippedUnsupported, 1);
  // 在未模拟规则之前就命中，则是确定的
  assert.equal(run(SAMPLE, 'www.example.com').uncertain, false);
});

test('没有 MATCH 且无一命中时，hit 为空', () => {
  const r = run('DOMAIN,a.example.com,DIRECT', 'b.example.com');
  assert.equal(r.hit, undefined);
});

test('格式错误与未知类型标为 invalid，逻辑规则标为未模拟', () => {
  const { rules } = parseRules(
    ['DOMAIN-SUFFIX,example.com', 'FOO,bar,DIRECT', 'MATCH', 'AND,((DOMAIN,example.com),(NETWORK,UDP)),DIRECT', 'GEOSITE,cn,DIRECT'].join('\n'),
  );
  assert.deepEqual(
    rules.map((r) => r.status),
    ['invalid', 'invalid', 'invalid', 'unsupported', 'unsupported'],
  );
});

test('空行、纯注释与带引号的条目', () => {
  const { rules } = parseRules(`\n# 注释\n  - "DOMAIN,quoted.example.com,DIRECT"\n  - 'MATCH,REJECT'\n`);
  assert.equal(rules.length, 2);
  assert.equal(rules[0]!.payload, 'quoted.example.com');
  assert.equal(rules[1]!.policy, 'REJECT');
});

test('规则条数上限', () => {
  const many = Array.from({ length: MAX_RULES + 50 }, (_, i) => `DOMAIN,h${i}.example.com,DIRECT`).join('\n');
  const { rules, truncated } = parseRules(many);
  assert.equal(rules.length, MAX_RULES);
  assert.equal(truncated, true);
});

test('normalizeHost：网址、端口、末尾的点、IP 与非法输入', () => {
  assert.equal(normalizeHost('https://WWW.Example.com:8443/path?q=1').host, 'www.example.com');
  assert.equal(normalizeHost('www.example.com:443').host, 'www.example.com');
  assert.equal(normalizeHost('www.example.com.').host, 'www.example.com');
  assert.equal(normalizeHost('').ok, false);
  const ip = normalizeHost('192.0.2.8');
  assert.equal(ip.ok, false);
  assert.equal(ip.isIp, true);
  assert.equal(normalizeHost('[2001:db8::1]').isIp, true);
  assert.equal(normalizeHost('<script>alert(1)</script>').ok, false);
  assert.equal(normalizeHost('exa mple.com').ok, false);
});
