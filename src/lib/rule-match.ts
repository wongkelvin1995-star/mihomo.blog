/**
 * 规则匹配模拟（实验室工具与单元测试共用）。
 *
 * 只模拟四种不依赖 DNS、IP 与外部数据的规则类型：DOMAIN、DOMAIN-SUFFIX、DOMAIN-KEYWORD、MATCH。
 * 语义依据上游文档 config/rules（Meta-Docs ae1be0ea）：自上而下匹配，先命中者生效；
 * DOMAIN-SUFFIX,example.com 匹配 example.com 及其子域，不匹配 notexample.com；
 * v1.19.35 更新说明：规则匹配时域名一律转为小写。
 *
 * 其他规则类型一律标记为“未模拟”。真实内核可能在这些规则处就已命中，
 * 因此只要命中点之前存在未模拟的规则，结果就会被标记为“不确定”。
 */

export const SIMULATED_TYPES = ['DOMAIN', 'DOMAIN-SUFFIX', 'DOMAIN-KEYWORD', 'MATCH'] as const;
export type SimulatedType = (typeof SIMULATED_TYPES)[number];

/** 上游文档列出的规则类型（用于区分“未模拟”与“无法识别”） */
export const KNOWN_TYPES = new Set<string>([
  ...SIMULATED_TYPES,
  'DOMAIN-WILDCARD', 'DOMAIN-REGEX', 'GEOSITE',
  'IP-CIDR', 'IP-CIDR6', 'IP-SUFFIX', 'IP-ASN', 'GEOIP',
  'SRC-GEOIP', 'SRC-IP-ASN', 'SRC-IP-CIDR', 'SRC-IP-SUFFIX',
  'DST-PORT', 'SRC-PORT', 'IN-PORT', 'IN-TYPE', 'IN-USER', 'IN-NAME', 'REMATCH-NAME',
  'PROCESS-PATH', 'PROCESS-PATH-WILDCARD', 'PROCESS-PATH-REGEX',
  'PROCESS-NAME', 'PROCESS-NAME-WILDCARD', 'PROCESS-NAME-REGEX',
  'UID', 'NETWORK', 'DSCP', 'RULE-SET', 'AND', 'OR', 'NOT', 'SUB-RULE',
]);

export const MAX_RULES = 2000;
export const MAX_INPUT_CHARS = 200_000;

export type RuleStatus = 'simulated' | 'unsupported' | 'invalid';

export interface ParsedRule {
  /** 在输入文本中的行号（从 1 开始） */
  line: number;
  raw: string;
  type: string;
  payload: string;
  policy: string;
  params: string[];
  status: RuleStatus;
  /** status 不是 simulated 时的原因 */
  reason?: string;
}

export interface ParseResult {
  rules: ParsedRule[];
  truncated: boolean;
}

function stripLine(line: string): string {
  let s = line;
  // 去掉行尾注释：# 必须在行首或前面有空白才算注释
  const hash = s.search(/(^|\s)#/);
  if (hash >= 0) s = s.slice(0, hash);
  s = s.trim();
  if (s.startsWith('- ')) s = s.slice(2).trim();
  else if (s === '-') s = '';
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    s = s.slice(1, -1).trim();
  }
  return s;
}

/** 把粘贴的文本解析为规则列表。接受带或不带 `rules:` 与 `- ` 前缀的写法。 */
export function parseRules(text: string): ParseResult {
  const rules: ParsedRule[] = [];
  let truncated = false;
  const lines = text.slice(0, MAX_INPUT_CHARS).split(/\r?\n/);
  if (text.length > MAX_INPUT_CHARS) truncated = true;

  for (let i = 0; i < lines.length; i++) {
    const cleaned = stripLine(lines[i] ?? '');
    if (!cleaned) continue;
    if (/^rules\s*:\s*$/.test(cleaned)) continue;
    if (rules.length >= MAX_RULES) {
      truncated = true;
      break;
    }
    const base = { line: i + 1, raw: cleaned };

    // 逻辑规则与子规则带括号，逗号含义不同，直接归为未模拟
    const head = cleaned.split(',')[0]!.trim().toUpperCase();
    if (cleaned.includes('(')) {
      rules.push({ ...base, type: head, payload: '', policy: '', params: [], status: 'unsupported', reason: '逻辑规则或子规则，本工具不模拟' });
      continue;
    }

    const parts = cleaned.split(',').map((p) => p.trim());
    const type = (parts[0] ?? '').toUpperCase();

    if (type === 'MATCH') {
      const policy = parts[1] ?? '';
      if (!policy) rules.push({ ...base, type, payload: '', policy: '', params: [], status: 'invalid', reason: 'MATCH 后面缺少策略名' });
      else rules.push({ ...base, type, payload: '', policy, params: parts.slice(2), status: 'simulated' });
      continue;
    }

    const payload = parts[1] ?? '';
    const policy = parts[2] ?? '';
    const params = parts.slice(3);

    if (!KNOWN_TYPES.has(type)) {
      rules.push({ ...base, type, payload, policy, params, status: 'invalid', reason: `无法识别的规则类型“${parts[0]}”` });
      continue;
    }
    if (!payload || !policy) {
      rules.push({ ...base, type, payload, policy, params, status: 'invalid', reason: '格式应为“类型,内容,策略”，缺少内容或策略' });
      continue;
    }
    if (!(SIMULATED_TYPES as readonly string[]).includes(type)) {
      rules.push({ ...base, type, payload, policy, params, status: 'unsupported', reason: unsupportedReason(type) });
      continue;
    }
    rules.push({ ...base, type, payload: payload.toLowerCase(), policy, params, status: 'simulated' });
  }
  return { rules, truncated };
}

function unsupportedReason(type: string): string {
  if (type.startsWith('IP-') || type === 'GEOIP') return '需要目标 IP（可能触发 DNS 解析），本工具不模拟';
  if (type === 'GEOSITE' || type === 'RULE-SET') return '依赖外部数据文件或规则集合，本工具不模拟';
  if (type.startsWith('PROCESS-') || type === 'UID') return '依赖发起连接的进程信息，本工具不模拟';
  if (type.startsWith('SRC-') || type.startsWith('IN-') || type.endsWith('-PORT') || type === 'NETWORK' || type === 'DSCP')
    return '依赖来源地址、端口或入站信息，本工具不模拟';
  if (type === 'DOMAIN-WILDCARD' || type === 'DOMAIN-REGEX') return '通配与正则的细节以内核实现为准，本工具不模拟';
  return '本工具不模拟这种规则类型';
}

export interface HostCheck {
  ok: boolean;
  host: string;
  /** 输入不是可用域名时的说明 */
  message?: string;
  isIp: boolean;
}

/** 规范化用户输入的域名：接受完整网址，转小写，去掉末尾的点。 */
export function normalizeHost(input: string): HostCheck {
  let s = input.trim();
  if (!s) return { ok: false, host: '', isIp: false, message: '请输入一个要测试的域名，例如 www.example.com' };
  if (s.length > 2048) return { ok: false, host: '', isIp: false, message: '输入过长' };
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) {
    try {
      s = new URL(s).hostname;
    } catch {
      return { ok: false, host: '', isIp: false, message: '看起来是网址，但无法解析出主机名' };
    }
  } else {
    s = s.split('/')[0]!.split('?')[0]!;
    // 去掉端口（IPv6 字面量保留）
    if (!s.includes('[') && s.split(':').length === 2) s = s.split(':')[0]!;
  }
  s = s.replace(/^\[|\]$/g, '').replace(/\.$/, '').toLowerCase();
  const isIpv4 = /^\d{1,3}(\.\d{1,3}){3}$/.test(s);
  const isIpv6 = s.includes(':') && /^[0-9a-f:.]+$/.test(s);
  if (isIpv4 || isIpv6) {
    return {
      ok: false,
      host: s,
      isIp: true,
      message: '输入的是 IP 地址。域名类规则不会匹配没有域名的请求，而 IP 类规则本工具不模拟。',
    };
  }
  if (s.length > 253 || !/^[a-z0-9_]([a-z0-9_-]*[a-z0-9_])?(\.[a-z0-9_]([a-z0-9_-]*[a-z0-9_])?)*$/.test(s)) {
    // 允许国际化域名的原始写法，其余字符一律拒绝
    if (!/^[\p{L}\p{N}_-]+(\.[\p{L}\p{N}_-]+)*$/u.test(s)) {
      return { ok: false, host: s, isIp: false, message: '这不像一个域名。请只输入主机名，例如 www.example.com' };
    }
  }
  return { ok: true, host: s, isIp: false };
}

export type StepOutcome = 'hit' | 'miss' | 'unsupported' | 'invalid' | 'not-reached';

export interface TraceStep {
  rule: ParsedRule;
  outcome: StepOutcome;
  explain: string;
}

export interface MatchResult {
  host: string;
  trace: TraceStep[];
  hit?: ParsedRule;
  /** 命中点之前有未模拟的规则：真实内核的结果可能不同 */
  uncertain: boolean;
  skippedUnsupported: number;
  skippedInvalid: number;
}

export function matchesRule(rule: ParsedRule, host: string): boolean {
  switch (rule.type) {
    case 'DOMAIN':
      return host === rule.payload;
    case 'DOMAIN-SUFFIX':
      return host === rule.payload || host.endsWith('.' + rule.payload);
    case 'DOMAIN-KEYWORD':
      return host.includes(rule.payload);
    case 'MATCH':
      return true;
    default:
      return false;
  }
}

function explain(rule: ParsedRule, host: string, hit: boolean): string {
  switch (rule.type) {
    case 'DOMAIN':
      return hit ? `${host} 与 ${rule.payload} 完全相同` : `${host} 不等于 ${rule.payload}（DOMAIN 只匹配完整域名）`;
    case 'DOMAIN-SUFFIX':
      return hit
        ? host === rule.payload
          ? `${host} 就是 ${rule.payload} 本身`
          : `${host} 以 .${rule.payload} 结尾，是它的子域`
        : `${host} 既不是 ${rule.payload}，也不以 .${rule.payload} 结尾`;
    case 'DOMAIN-KEYWORD':
      return hit ? `${host} 中包含“${rule.payload}”` : `${host} 中不包含“${rule.payload}”`;
    case 'MATCH':
      return '兜底规则，匹配所有请求';
    default:
      return '';
  }
}

/** 自上而下模拟匹配。host 必须已经过 normalizeHost。 */
export function simulate(rules: ParsedRule[], host: string): MatchResult {
  const trace: TraceStep[] = [];
  let hit: ParsedRule | undefined;
  let skippedUnsupported = 0;
  let skippedInvalid = 0;

  for (const rule of rules) {
    if (hit) {
      trace.push({ rule, outcome: 'not-reached', explain: '已在前面命中，不再向下匹配' });
      continue;
    }
    if (rule.status === 'invalid') {
      skippedInvalid += 1;
      trace.push({ rule, outcome: 'invalid', explain: rule.reason ?? '格式有误' });
      continue;
    }
    if (rule.status === 'unsupported') {
      skippedUnsupported += 1;
      trace.push({ rule, outcome: 'unsupported', explain: rule.reason ?? '未模拟' });
      continue;
    }
    const ok = matchesRule(rule, host);
    trace.push({ rule, outcome: ok ? 'hit' : 'miss', explain: explain(rule, host, ok) });
    if (ok) hit = rule;
  }
  return { host, trace, hit, uncertain: skippedUnsupported > 0, skippedUnsupported, skippedInvalid };
}
