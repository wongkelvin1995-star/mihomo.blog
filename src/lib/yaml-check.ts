/**
 * YAML 本地检查（实验室工具、模板校验脚本与单元测试共用）。
 *
 * 安全边界：
 *  - 只调用 yaml 库做解析，不执行任何内容；自定义标签不会被解析成对象，只会给出警告。
 *  - 限制输入大小、行数与别名展开次数，防止“别名炸弹”耗尽内存。
 *  - 不发起任何网络请求，不读取文件，不保存输入。
 *
 * 能力边界：这里的“字段提示”是基于常见字段表的静态检查，不等于 Mihomo 内核的语义校验。
 */
import { LineCounter, isMap, isScalar, isSeq, parseAllDocuments, type Document, type Node } from 'yaml';

export const YAML_LIMITS = {
  maxBytes: 512 * 1024,
  maxLines: 20_000,
  maxAliasCount: 100,
} as const;

export type IssueLevel = 'error' | 'warning' | 'hint';

export interface Issue {
  level: IssueLevel;
  code: string;
  message: string;
  line?: number;
  col?: number;
}

export interface CheckSummary {
  topKeys: string[];
  proxies: number;
  proxyGroups: number;
  rules: number;
  proxyProviders: number;
  ruleProviders: number;
}

export interface CheckResult {
  /** YAML 语法是否通过（没有 error 级问题） */
  syntaxOk: boolean;
  issues: Issue[];
  summary?: CheckSummary;
}

/** 上游文档与 v1.19.35 源码中出现的顶层字段（不保证完整） */
export const KNOWN_TOP_KEYS = new Set([
  'port', 'socks-port', 'mixed-port', 'redir-port', 'tproxy-port', 'allow-lan', 'bind-address', 'lan-allowed-ips',
  'lan-disallowed-ips', 'authentication', 'skip-auth-prefixes', 'mode', 'log-level', 'ipv6', 'keep-alive-interval',
  'keep-alive-idle', 'disable-keep-alive', 'find-process-mode', 'external-controller', 'external-controller-cors',
  'external-controller-unix', 'external-controller-pipe', 'external-controller-tls', 'external-controller-routing-mark',
  'external-doh-server', 'secret', 'external-ui', 'external-ui-name', 'external-ui-url', 'profile', 'unified-delay',
  'tcp-concurrent', 'interface-name', 'routing-mark', 'tls', 'global-client-fingerprint', 'geodata-mode', 'geodata-loader',
  'geo-auto-update', 'geo-update-interval', 'geox-url', 'global-ua', 'etag-support', 'dns', 'hosts', 'ntp', 'tun', 'sniffer',
  'proxies', 'proxy-providers', 'proxy-groups', 'rules', 'rule-providers', 'sub-rules', 'listeners', 'tunnels',
  'experimental', 'iptables', 'tuic-server', 'ss-config', 'vmess-config',
]);

const BUILT_IN_POLICIES = new Set(['DIRECT', 'REJECT', 'REJECT-DROP', 'PASS', 'PASS-RULE', 'COMPATIBLE', 'GLOBAL']);

const ERROR_ZH: Record<string, string> = {
  TAB_AS_INDENT: '缩进里出现了 Tab。YAML 的缩进只能用空格。',
  BAD_INDENT: '缩进不一致：同一层级的内容必须左对齐。',
  DUPLICATE_KEY: '同一层级出现了重复的键。',
  MISSING_CHAR: '缺少必要的字符（常见原因：冒号后面少了空格，或引号、括号没有闭合）。',
  BLOCK_AS_IMPLICIT_KEY: '这一行被当成了键，但内容跨了多行（常见原因：上一行缺少冒号或缩进错位）。',
  MULTILINE_IMPLICIT_KEY: '键不能跨多行书写。',
  UNEXPECTED_TOKEN: '这里出现了解析器没有预料到的内容（常见原因：缩进错位，或值里有未加引号的特殊字符）。',
  BAD_ALIAS: '别名（*名称）引用了不存在的锚点（&名称）。',
  ALIAS_PROPS: '别名后面不能再带其他属性。',
  BAD_SCALAR_START: '值以特殊字符开头（如 @、`、%），需要用引号包起来。',
  BAD_DQ_ESCAPE: '双引号字符串里有无效的转义。Windows 路径建议用单引号。',
  MISSING_ANCHOR: '引用的锚点不存在。',
  KEY_OVER_1024_CHARS: '键过长。',
  IMPOSSIBLE: '解析器遇到了无法处理的结构。',
};

function posOf(lc: LineCounter, offset: number | undefined) {
  if (offset === undefined || offset < 0) return {};
  const p = lc.linePos(offset);
  return { line: p.line, col: p.col };
}

function nodePos(lc: LineCounter, node: unknown) {
  const range = (node as Node | undefined)?.range;
  return range ? posOf(lc, range[0]) : {};
}

function scalarString(node: unknown): string | undefined {
  if (isScalar(node) && (typeof node.value === 'string' || typeof node.value === 'number')) return String(node.value);
  return undefined;
}

export function checkYaml(text: string): CheckResult {
  const issues: Issue[] = [];
  const bytes = new TextEncoder().encode(text).length;
  if (bytes > YAML_LIMITS.maxBytes) {
    issues.push({
      level: 'error',
      code: 'TOO_LARGE',
      message: `内容约 ${(bytes / 1024).toFixed(0)} KB，超过本工具 ${YAML_LIMITS.maxBytes / 1024} KB 的上限，未解析。请只粘贴需要检查的片段。`,
    });
    return { syntaxOk: false, issues };
  }
  const lineCount = text.split('\n').length;
  if (lineCount > YAML_LIMITS.maxLines) {
    issues.push({ level: 'error', code: 'TOO_MANY_LINES', message: `共 ${lineCount} 行，超过本工具 ${YAML_LIMITS.maxLines} 行的上限，未解析。` });
    return { syntaxOk: false, issues };
  }
  if (text.trim() === '') {
    issues.push({ level: 'error', code: 'EMPTY', message: '没有可检查的内容。' });
    return { syntaxOk: false, issues };
  }

  const lc = new LineCounter();
  let docs: Document.Parsed[];
  try {
    const parsed = parseAllDocuments(text, {
      lineCounter: lc,
      prettyErrors: false,
      uniqueKeys: true,
      merge: true,
      version: '1.2',
      schema: 'core',
      customTags: [],
    });
    docs = Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    issues.push({ level: 'error', code: 'PARSER_CRASH', message: `解析器异常终止：${(err as Error).message}` });
    return { syntaxOk: false, issues };
  }

  if (docs.length === 0) {
    issues.push({ level: 'error', code: 'EMPTY', message: '没有解析到任何 YAML 文档。' });
    return { syntaxOk: false, issues };
  }
  if (docs.length > 1) {
    issues.push({
      level: 'warning',
      code: 'MULTIPLE_DOCS',
      message: `内容里有 ${docs.length} 个用 --- 分隔的文档。配置文件通常只应包含一个文档，下面只检查第一个。`,
    });
  }
  const doc = docs[0]!;

  for (const e of doc.errors) {
    const where = e.pos ? lc.linePos(e.pos[0]) : undefined;
    const zh = ERROR_ZH[e.code];
    issues.push({
      level: 'error',
      code: e.code,
      message: zh ? `${zh}（解析器原文：${e.message.split('\n')[0]}）` : e.message.split('\n')[0]!,
      line: where?.line,
      col: where?.col,
    });
  }
  for (const w of doc.warnings) {
    const where = w.pos ? lc.linePos(w.pos[0]) : undefined;
    issues.push({
      level: 'warning',
      code: w.code,
      message:
        w.code === 'TAG_RESOLVE_FAILED'
          ? `遇到无法识别的自定义标签，已按普通文本处理，不会执行任何内容。（解析器原文：${w.message.split('\n')[0]}）`
          : w.message.split('\n')[0]!,
      line: where?.line,
      col: where?.col,
    });
  }

  const syntaxOk = doc.errors.length === 0;
  if (!syntaxOk) return { syntaxOk, issues: sortIssues(issues) };

  // 别名展开次数检查（防别名炸弹）
  let data: unknown;
  try {
    data = doc.toJS({ maxAliasCount: YAML_LIMITS.maxAliasCount });
  } catch (err) {
    issues.push({
      level: 'error',
      code: 'ALIAS_LIMIT',
      message: `别名（*名称）展开次数超过本工具上限 ${YAML_LIMITS.maxAliasCount}，已停止处理。（${(err as Error).message}）`,
    });
    return { syntaxOk: false, issues: sortIssues(issues) };
  }

  const root = doc.contents;
  if (!isMap(root)) {
    issues.push({
      level: 'warning',
      code: 'ROOT_NOT_MAP',
      message: '语法正确，但顶层不是“键: 值”的映射结构。Mihomo 的配置文件顶层应当是映射。',
    });
    return { syntaxOk, issues: sortIssues(issues) };
  }

  const summary = fieldHints(root, lc, issues, data as Record<string, unknown>);
  return { syntaxOk, issues: sortIssues(issues), summary };
}

function sortIssues(issues: Issue[]): Issue[] {
  const rank: Record<IssueLevel, number> = { error: 0, warning: 1, hint: 2 };
  return issues.sort((a, b) => rank[a.level] - rank[b.level] || (a.line ?? 1e9) - (b.line ?? 1e9));
}

type YMap = Extract<Document.Parsed['contents'], { items: unknown[] }>;

function getNode(map: unknown, key: string): unknown {
  if (!isMap(map)) return undefined;
  return map.get(key, true);
}

function pairKeyPos(map: unknown, key: string, lc: LineCounter) {
  if (!isMap(map)) return {};
  const pair = map.items.find((p) => scalarString(p.key) === key);
  return pair ? nodePos(lc, pair.key) : {};
}

function names(seq: unknown): { name: string; node: unknown }[] {
  if (!isSeq(seq)) return [];
  const out: { name: string; node: unknown }[] = [];
  for (const item of seq.items) {
    const n = scalarString(getNode(item, 'name'));
    if (n !== undefined) out.push({ name: n, node: item });
  }
  return out;
}

function mapKeys(map: unknown): string[] {
  if (!isMap(map)) return [];
  return map.items.map((p) => scalarString(p.key)).filter((k): k is string => k !== undefined);
}

function isLoopback(addr: string): boolean {
  const host = addr.replace(/:\d+$/, '').replace(/^\[|\]$/g, '');
  return host === '127.0.0.1' || host === 'localhost' || host === '::1';
}

function fieldHints(root: YMap, lc: LineCounter, issues: Issue[], data: Record<string, unknown>): CheckSummary {
  const topKeys = mapKeys(root);

  for (const key of topKeys) {
    if (!KNOWN_TOP_KEYS.has(key)) {
      issues.push({
        level: 'hint',
        code: 'UNKNOWN_TOP_KEY',
        message: `顶层字段“${key}”不在本工具的常见字段表里。可能是拼写错误，也可能只是本工具没有收录（例如客户端自己的扩展字段、或供锚点复用的自定义键）。`,
        ...pairKeyPos(root, key, lc),
      });
    }
  }

  // ---- 安全相关提示 ----
  if (data['allow-lan'] === true) {
    issues.push({
      level: 'warning',
      code: 'ALLOW_LAN',
      message: 'allow-lan 为 true：局域网内的其他设备可以使用本机的代理端口。确实需要时，请同时用 lan-allowed-ips 限定来源并设置 authentication。',
      ...pairKeyPos(root, 'allow-lan', lc),
    });
  }
  const controller = data['external-controller'];
  if (typeof controller === 'string' && controller !== '') {
    if (!isLoopback(controller)) {
      issues.push({
        level: 'warning',
        code: 'CONTROLLER_EXPOSED',
        message: 'external-controller 没有绑定在回环地址（127.0.0.1）。控制端点可以切换节点、修改配置，不应暴露给局域网或公网。',
        ...pairKeyPos(root, 'external-controller', lc),
      });
    }
    const secret = data['secret'];
    if (secret === undefined || secret === null || secret === '') {
      issues.push({
        level: 'warning',
        code: 'CONTROLLER_NO_SECRET',
        message: '开启了 external-controller 但没有设置 secret。默认的跨域设置允许任意网页尝试访问这个端点，请设置一个足够随机的 secret。',
        ...pairKeyPos(root, 'external-controller', lc),
      });
    }
  }
  const dns = data['dns'];
  if (dns && typeof dns === 'object') {
    const d = dns as Record<string, unknown>;
    if (typeof d['listen'] === 'string' && !isLoopback(d['listen'])) {
      issues.push({
        level: 'hint',
        code: 'DNS_LISTEN_EXPOSED',
        message: 'dns.listen 没有绑定在回环地址：内置 DNS 服务会对其他设备开放。只给本机用时写 127.0.0.1:端口。',
        ...pairKeyPos(getNode(root, 'dns'), 'listen', lc),
      });
    }
    if (d['enable'] === true && !Array.isArray(d['nameserver'])) {
      issues.push({
        level: 'hint',
        code: 'DNS_DEFAULT_NAMESERVER',
        message: 'dns.enable 为 true 但没有写 nameserver：按 v1.19.35 源码，内核会使用内置的公共 DNS 服务器。请确认这是你想要的。',
        ...pairKeyPos(root, 'dns', lc),
      });
    }
  }
  const tun = data['tun'];
  if (tun && typeof tun === 'object' && (tun as Record<string, unknown>)['enable'] === true) {
    issues.push({
      level: 'hint',
      code: 'TUN_ENABLED',
      message: 'tun.enable 为 true：需要管理员或 root 权限，并会修改系统路由。请确认你知道怎样关闭它并恢复网络。',
      ...pairKeyPos(root, 'tun', lc),
    });
  }
  if (JSON.stringify(data).includes('"skip-cert-verify":true')) {
    issues.push({
      level: 'warning',
      code: 'SKIP_CERT_VERIFY',
      message: '配置里有 skip-cert-verify: true：这会跳过 TLS 证书校验，连接可能被中间人冒充。不建议使用。',
    });
  }

  // ---- 引用关系 ----
  const proxiesNode = getNode(root, 'proxies');
  const groupsNode = getNode(root, 'proxy-groups');
  const proxyNames = names(proxiesNode);
  const groupNames = names(groupsNode);
  const providerNames = new Set(mapKeys(getNode(root, 'proxy-providers')));
  const ruleProviderNames = new Set(mapKeys(getNode(root, 'rule-providers')));

  for (const [label, list] of [
    ['proxies', proxyNames],
    ['proxy-groups', groupNames],
  ] as const) {
    const seen = new Set<string>();
    for (const item of list) {
      if (seen.has(item.name)) {
        issues.push({ level: 'warning', code: 'DUPLICATE_NAME', message: `${label} 里有重复的 name：“${item.name}”。名称必须唯一。`, ...nodePos(lc, item.node) });
      }
      seen.add(item.name);
    }
  }

  const policySet = new Set<string>([...BUILT_IN_POLICIES, ...proxyNames.map((p) => p.name), ...groupNames.map((g) => g.name)]);

  if (isSeq(groupsNode)) {
    for (const g of groupsNode.items) {
      const gName = scalarString(getNode(g, 'name')) ?? '（未命名）';
      const members = getNode(g, 'proxies');
      if (isSeq(members)) {
        for (const m of members.items) {
          const name = scalarString(m);
          if (name !== undefined && !policySet.has(name)) {
            issues.push({
              level: 'warning',
              code: 'GROUP_UNKNOWN_MEMBER',
              message: `代理组“${gName}”引用了“${name}”，但在 proxies 与 proxy-groups 里都找不到这个名称。`,
              ...nodePos(lc, m),
            });
          }
        }
      }
      const use = getNode(g, 'use');
      if (isSeq(use)) {
        for (const u of use.items) {
          const name = scalarString(u);
          if (name !== undefined && !providerNames.has(name)) {
            issues.push({
              level: 'warning',
              code: 'GROUP_UNKNOWN_PROVIDER',
              message: `代理组“${gName}”的 use 引用了“${name}”，但 proxy-providers 里没有定义它。`,
              ...nodePos(lc, u),
            });
          }
        }
      }
    }
  }

  const rulesNode = getNode(root, 'rules');
  let ruleCount = 0;
  if (isSeq(rulesNode)) {
    ruleCount = rulesNode.items.length;
    rulesNode.items.forEach((item, i) => {
      const raw = scalarString(item);
      if (raw === undefined) {
        issues.push({ level: 'warning', code: 'RULE_NOT_STRING', message: `第 ${i + 1} 条规则不是一行文本。每条规则应写成“类型,内容,策略”。`, ...nodePos(lc, item) });
        return;
      }
      if (raw.includes('(')) return; // 逻辑规则不做静态拆分
      const parts = raw.split(',').map((s) => s.trim());
      const type = (parts[0] ?? '').toUpperCase();
      const policy = type === 'MATCH' ? parts[1] : parts[2];
      if (!policy) {
        issues.push({ level: 'warning', code: 'RULE_INCOMPLETE', message: `规则“${raw}”缺少策略名。`, ...nodePos(lc, item) });
        return;
      }
      if (!policySet.has(policy)) {
        issues.push({
          level: 'warning',
          code: 'RULE_UNKNOWN_POLICY',
          message: `规则“${raw}”指向策略“${policy}”，但在 proxies 与 proxy-groups 里都找不到它。`,
          ...nodePos(lc, item),
        });
      }
      if (type === 'RULE-SET' && parts[1] && !ruleProviderNames.has(parts[1])) {
        issues.push({
          level: 'warning',
          code: 'RULE_UNKNOWN_SET',
          message: `规则“${raw}”引用了规则集合“${parts[1]}”，但 rule-providers 里没有定义它。`,
          ...nodePos(lc, item),
        });
      }
      if (type === 'MATCH' && i !== rulesNode.items.length - 1) {
        issues.push({
          level: 'hint',
          code: 'MATCH_NOT_LAST',
          message: 'MATCH 会匹配所有请求，它后面的规则永远不会被用到。通常应把它放在最后一条。',
          ...nodePos(lc, item),
        });
      }
    });
    const last = scalarString(rulesNode.items.at(-1));
    if (ruleCount > 0 && last !== undefined && !last.toUpperCase().startsWith('MATCH')) {
      issues.push({
        level: 'hint',
        code: 'NO_FINAL_MATCH',
        message: '规则列表没有以 MATCH 结尾。没有命中任何规则的请求将按内核的默认行为处理，建议显式写一条 MATCH 兜底。',
        ...pairKeyPos(root, 'rules', lc),
      });
    }
  } else if (rulesNode !== undefined) {
    issues.push({ level: 'warning', code: 'RULES_NOT_LIST', message: 'rules 应当是一个列表（每条规则以“- ”开头）。', ...pairKeyPos(root, 'rules', lc) });
  }

  // 定义了但没有被引用的规则集合
  if (ruleProviderNames.size > 0 && isSeq(rulesNode)) {
    const used = new Set<string>();
    for (const item of rulesNode.items) {
      const raw = scalarString(item) ?? '';
      for (const m of raw.matchAll(/RULE-SET,\s*([^,)\s]+)/gi)) used.add(m[1]!);
    }
    for (const name of ruleProviderNames) {
      if (!used.has(name)) {
        issues.push({
          level: 'hint',
          code: 'RULE_SET_UNUSED',
          message: `规则集合“${name}”已定义，但 rules 里没有用 RULE-SET 引用它（也可能被 dns 等其他位置引用）。只定义不引用不会参与规则匹配。`,
          ...pairKeyPos(getNode(root, 'rule-providers'), name, lc),
        });
      }
    }
  }

  return {
    topKeys,
    proxies: isSeq(proxiesNode) ? proxiesNode.items.length : 0,
    proxyGroups: isSeq(groupsNode) ? groupsNode.items.length : 0,
    rules: ruleCount,
    proxyProviders: providerNames.size,
    ruleProviders: ruleProviderNames.size,
  };
}
