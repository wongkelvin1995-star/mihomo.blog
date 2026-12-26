/** 实验室工具的内置示例。全部使用保留域名与文档保留网段，不含任何真实服务。 */

export const YAML_VALID = `# 示例：一份语法正确的最小配置
mixed-port: 7890
allow-lan: false
mode: rule
log-level: info

proxies: []

proxy-groups:
  - name: "演示出口"
    type: select
    proxies:
      - DIRECT
      - REJECT

rules:
  - DOMAIN,ads.example.com,REJECT
  - DOMAIN-SUFFIX,example.com,演示出口
  - MATCH,DIRECT
`;

/** 第 4 行用了 Tab 缩进，第 9 行引用了不存在的策略 */
export const YAML_BROKEN = `# 示例：包含两个典型问题
mixed-port: 7890
dns:
\tenable: false
proxy-groups:
  - name: "演示出口"
    type: select
    proxies: [DIRECT]
rules:
  - DOMAIN-SUFFIX,example.com,不存在的策略
  - MATCH,DIRECT
`;

/** 语法正确，但有多处不安全设置，用来演示字段提示 */
export const YAML_RISKY = `# 示例：语法正确，但有几处需要留意的设置
mixed-port: 7890
allow-lan: true
external-controller: 0.0.0.0:9090
dns:
  enable: true
  listen: 0.0.0.0:1053
rule-providers:
  demo-set:
    type: inline
    behavior: domain
    payload:
      - "+.example.org"
rules:
  - MATCH,DIRECT
  - DOMAIN-SUFFIX,example.com,DIRECT
`;

export const RULES_SAMPLE = `rules:
  - DOMAIN,ads.example.com,REJECT
  - DOMAIN-SUFFIX,example.com,演示出口
  - DOMAIN-KEYWORD,tracker,REJECT
  - IP-CIDR,192.0.2.0/24,DIRECT,no-resolve
  - MATCH,DIRECT
`;

export const RULES_SAMPLE_HOSTS = ['ads.example.com', 'www.example.com', 'notexample.com', 'my-tracker.example.net', 'unrelated.example.org'];

export const DIFF_LEFT = `mixed-port: 7890
allow-lan: false
mode: rule
log-level: info

dns:
  enable: false

proxy-groups:
  - name: "手动选择"
    type: select
    proxies:
      - DIRECT

rules:
  - DOMAIN-SUFFIX,example.com,手动选择
  - MATCH,DIRECT
`;

export const DIFF_RIGHT = `mixed-port: 7890
allow-lan: true
mode: rule
log-level: debug

dns:
  enable: false

tun:
  enable: true

proxy-groups:
  - name: "手动选择"
    type: select
    proxies:
      - DIRECT
      - REJECT

rules:
  - DOMAIN,ads.example.com,REJECT
  - DOMAIN-SUFFIX,example.com,手动选择
  - MATCH,DIRECT
`;
