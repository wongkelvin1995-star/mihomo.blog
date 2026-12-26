---
title: "Mihomo nameserver-policy：按域名指定 DNS 服务器"
h1: "Mihomo nameserver-policy 与分流解析"
description: "说明 Mihomo nameserver-policy 的键和值怎么写、它与 nameserver 和 fallback 的优先关系，以及 proxy-server-nameserver、direct-nameserver 各自负责哪类解析，并附“名字解析不出来该看哪个字段”的决策表。"
section: config
keyword: "Mihomo nameserver-policy"
priority: P1
duration: 15
prereqs: ["/config/dns/"]
goals:
  - "能写出以通配域名、geosite: 和 rule-set: 为键的 nameserver-policy"
  - "知道 nameserver-policy 优先于 nameserver 与 fallback"
  - "能说明 proxy-server-nameserver 解决的循环依赖问题"
  - "能按解析对象找到该检查的字段"
applies: "Mihomo v1.19.35（稳定版）"
verify: source
sources: ["wiki-dns", "wiki-dns-diagram", "wiki-syntax", "mihomo-src-config"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/config/dns/", "/config/dns/fake-ip/", "/config/rule-providers/", "/config/geodata/", "/troubleshooting/dns/"]
quiz:
  - q: "一个域名同时符合 nameserver-policy 的某一项和 nameserver，查询发给谁？"
    a: "发给 nameserver-policy 那一项指定的服务器。按上游文档，nameserver-policy 优先于 nameserver 与 fallback。"
  - q: "为什么建议单独配置 proxy-server-nameserver？"
    a: "它只用来解析代理节点的域名。如果解析节点域名的 DNS 查询本身要经过代理，就会出现“要先连上代理才能解析代理域名”的循环，单独指定一组可直接到达的服务器能避免它。"
  - q: "开启 respect-rules 还需要配什么？"
    a: "需要同时配置 proxy-server-nameserver；按 v1.19.35 源码，缺少它时加载配置会报错。"
---

Mihomo nameserver-policy 让不同的域名使用不同的 DNS 服务器，例如内部域名交给内部 DNS、其余域名交给你选定的加密 DNS。本页说明它的写法与优先级，并把几个容易混淆的“专用解析”字段放在一起比较。读完后，遇到“某个名字解析不出来”，你能直接定位到该检查的字段。

## 先弄清它在解析路径里的位置

内核需要解析一个目标域名时，按上游文档的流程：**先看 `nameserver-policy` 有没有匹配项，有就用该项指定的服务器；没有才用 `nameserver`**，配置了 `fallback` 时再与它并发查询并经 `fallback-filter` 取舍。完整示意见 [DNS 配置](/config/dns/)。

`nameserver-policy` 只管“目标域名”这一类解析。另外两类有各自的字段：

- 代理节点的服务器域名 → `proxy-server-nameserver`
- DNS 服务器地址里的域名 → `default-nameserver`

## 最小示例

```yaml
mixed-port: 7890
allow-lan: false

rule-providers:
  internal-domains:
    type: inline
    behavior: domain
    payload:
      - "+.intranet.test"

dns:
  enable: true
  default-nameserver:
    - "<你信任的 DNS 服务器 IP>"
  nameserver:
    - "<你选择并信任的 DoH 地址>"
  nameserver-policy:
    "+.corp.test": "192.0.2.53"
    "rule-set:internal-domains":
      - "192.0.2.53"
      - "198.51.100.53"
    "www.example.com,+.example.org": "<另一个你信任的 DNS 地址>"
  proxy-server-nameserver:
    - "<用来解析节点域名的 DNS 地址>"
  direct-nameserver:
    - system
  direct-nameserver-follow-policy: false
```

`192.0.2.53` 与 `198.51.100.53` 是文档保留地址，代表“你的内部 DNS”，需要换成真实地址。示例明确写了 `nameserver`；启用 `dns.enable: true` 而不写它时，内核会使用内置的公共 DNS 服务器。

## 键和值怎么写

**键**决定哪些域名适用这一项：

| 键的形式 | 示例 | 说明 |
| --- | --- | --- |
| 域名或域名通配符 | `"+.corp.test"` | `+.` 含根域与所有子域；`*.` 只含一级子域；`.` 含所有子域但不含根域 |
| `geosite:` 加分类名 | `"geosite:<分类名>"` | 依赖 [GeoSite 数据](/config/geodata/) |
| `rule-set:` 加集合名 | `"rule-set:internal-domains"` | 引用[规则集合](/config/rule-providers/)；按源码，behavior 须为 `domain` 或 `classical`，后者只取其中的域名规则 |
| 逗号分隔多个 | `"www.example.com,+.example.org"` | 几个域名共用同一组服务器；`geosite:` 与 `rule-set:` 也可在冒号后用逗号列多个名称 |

**值**是一个服务器地址字符串，或多个地址组成的数组。地址写法与 `nameserver` 相同。键里有 `+`、`*`、`:`、`,` 等字符时，一律用引号包住。

## 与 fallback 的关系

- `fallback` 是“后备”服务器。按上游文档，配置它之后默认启用 `fallback-filter`，源码默认值是 `geoip: true`、`geoip-code: CN`，用来判断采用 `nameserver` 还是 `fallback` 的结果。
- `fallback-filter.geosite` 已被上游标记为废弃，文档建议改用 `nameserver-policy`；v1.19.35 源码在加载到它时会输出一条将被移除的警告。
- 两套机制的区别：`fallback-filter` 是“查完再按结果挑”，`nameserver-policy` 是“查之前就按域名定好发给谁”。后者更直接，也更容易推断。新写配置时优先用 `nameserver-policy` 表达意图。

## 三个专用解析字段

| 字段 | 负责什么 | 不配置时 | 相关开关 |
| --- | --- | --- | --- |
| `proxy-server-nameserver` | 只解析代理节点的服务器域名 | 遵循 `nameserver-policy`、`nameserver` 与 `fallback` | `proxy-server-nameserver-policy`：格式同 `nameserver-policy`，只在前者非空时生效 |
| `direct-nameserver` | 直连出口的域名解析 | 同上 | `direct-nameserver-follow-policy`：是否遵循 `nameserver-policy`，默认不遵循 |
| `default-nameserver` | 解析其他 DNS 服务器地址里的域名 | 使用源码内置的公共 DNS IP | 只能写 IP |

`proxy-server-nameserver` 存在的理由是避免循环：如果解析节点域名的查询要经过代理才能发出，而代理又要先解析出节点地址才能连上，两边就互相等待。给它一组不依赖代理就能到达的服务器即可。

`respect-rules: true` 让 DNS 连接本身也遵守路由规则。这有可能造成上面的循环，所以上游文档要求同时配置 `proxy-server-nameserver`；按 v1.19.35 源码，缺少时加载直接报错。上游文档还提示它不建议与 `prefer-h3` 一起使用。

## 地址后的附加参数

发往公网的 DNS 服务器地址后面可以用 `#` 附加参数，多个参数用 `&` 连接。这里只点到，细节以上游文档与你所用版本为准：

- `#代理名`：经指定的代理或网络接口发出查询；`#RULES` 表示遵守路由规则，等同于 `respect-rules`。
- `ecs=网段`、`ecs-override=true`：指定或强制覆盖查询携带的子网信息。
- `h3=true`：强制用 HTTP/3 建立 DoH 连接。
- `disable-ipv4=true`、`disable-ipv6=true`：丢弃 A 或 AAAA 回应。
- `skip-cert-verify=true`：跳过证书校验。**不建议使用**，它会让加密 DNS 失去防篡改的意义。

## 决策表：这个名字解析不出来，该看哪个字段

| 解析不出来的是什么 | 先看 | 再看 | 常见原因 |
| --- | --- | --- | --- |
| 要访问的业务域名 | `nameserver-policy` 是否有项匹配到它 | `nameserver`、`fallback` 与 `fallback-filter` | 被一条范围过宽的 policy 键截走，发给了解析不了它的服务器 |
| 代理节点的服务器域名 | `proxy-server-nameserver` | 它为空时看 `nameserver-policy` 与 `nameserver` | 解析节点域名的查询被要求走代理，形成循环 |
| DoH、DoT 地址里的主机名 | `default-nameserver` | — | 写了域名而不是 IP，或那几个 IP 在当前网络不可达 |
| 走直连出口的域名 | `direct-nameserver` | `direct-nameserver-follow-policy` | 直连专用的服务器解析不了这个域名 |
| 内部域名、局域网设备名 | `nameserver-policy` 里是否指向内部 DNS | `hosts` 与 [fake-ip-filter](/config/dns/fake-ip/) | 查询被发到了公网 DNS，对方不认识内部名称 |

## 动手步骤

**图形客户端用户**：通过客户端的 DNS 设置或[覆写](/config/override/)入口加入 `nameserver-policy`；客户端是否会改写 `dns` 段以其文档为准。改动前先备份。

**独立内核用户**

1. 备份 `config.yaml`，加入示例并替换全部占位符。
2. 用 `mihomo -t -d <你的配置目录>` 检查配置（可执行文件名以你下载的为准）。
3. 重载后，对每一类域名各挑一个，用系统自带的查询工具向内核的 DNS 监听地址查询。

## 预期结果

按上游文档与源码，应当：配置检查通过；匹配 policy 的域名由对应的服务器应答，其余域名由 `nameserver` 应答。要确认查询实际发给了谁，需要在你自己的 DNS 服务器日志或内核调试日志里核对；本站没有运行验证。

## 常见错误

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 报 `not found rule-set` | `rule-set:` 引用的集合没有定义 | 在 `rule-providers` 里补上同名集合 |
| 报 `rule provider type error, expect domain` | 引用了 behavior 为 `ipcidr` 的集合 | 换成 `domain` 或 `classical` 集合 |
| 报错里提到 `proxy-server-nameserver` 且含 `cannot be empty` 或 `disallow empty` | 写了 `proxy-server-nameserver-policy` 或开了 `respect-rules`，却没有配置它 | 补上 `proxy-server-nameserver` |
| YAML 解析报错，或 policy 不生效 | 键没加引号（以 `*` 开头的键会被 YAML 当成别名），或通配符写法不对 | 给键加引号，对照通配符说明 |

报错关键字取自 v1.19.35 源码。

## 恢复与回退

- 删除 `nameserver-policy` 整段并重载，所有目标域名回到由 `nameserver`（及 `fallback`）解析。
- 逐项排查时，一次只注释掉一项 policy，再用决策表复查。
- 改动出问题而一时找不到原因，用备份的配置换回；必要时把 `dns.enable` 设回 `false`，回到系统 DNS。更多现象见 [DNS 排错](/troubleshooting/dns/)。
