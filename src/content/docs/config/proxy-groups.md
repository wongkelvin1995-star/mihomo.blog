---
title: "Mihomo 代理组怎么配：select、url-test 与 fallback"
h1: "Mihomo 代理组：类型对比、健康检查与最终出口"
description: "Mihomo 代理组是规则与节点之间的策略层。本页对比 select、url-test、fallback、load-balance 与已标注弃用的 relay，说明 proxies、use、url、interval、filter 等通用字段，以及怎样沿着嵌套的组找到最终出口。"
section: config
keyword: "Mihomo 代理组"
priority: P0
duration: 20
prereqs: ["/config/outbounds/", "/config/proxy-providers/"]
goals:
  - "说清规则、代理组、节点三者的指向关系"
  - "按用途在 select、url-test、fallback、load-balance 之间做选择"
  - "读懂健康检查相关字段，并知道检查地址会被真实访问"
  - "沿着嵌套的代理组展开，找出一条连接的最终出口"
verify: source
sources: ["wiki-proxy-groups", "wiki-proxies", "wiki-general", "wiki-api"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/config/rules/", "/config/proxy-providers/", "/lab/rule-match/", "/troubleshooting/rule-not-matched/"]
quiz:
  - q: "规则写的是 MATCH,手动选择，而“手动选择”当前选中的是另一个代理组，流量最终从哪里出去？"
    a: "要继续展开被选中的那个组，直到落到一个具体节点或 DIRECT、REJECT 这样的内置出站为止，那才是最终出口。"
  - q: "代理组的 url 字段做健康检查时，会检查通过 use 引入的集合节点吗？"
    a: "按上游文档的说明，不会。它只检查组内 proxies 字段里的代理；集合节点的检查由集合自己的 health-check 负责。"
  - q: "load-balance 的三种 strategy 分别按什么分配？"
    a: "round-robin 把请求轮流分给不同节点；consistent-hashing 让相同目标地址的请求走同一节点；sticky-sessions 让相同来源与目标地址的请求走同一节点，缓存 10 分钟过期。"
---

Mihomo 代理组是夹在规则与节点之间的策略层：规则不直接决定用哪台服务器，而是指向一个组，再由组按自己的类型选出节点。这一页对比几种代理组的行为，说明通用字段与健康检查，并教你把嵌套的组一路展开到最终出口。读完后你应当能为不同用途选对类型，并看懂“这条连接到底从哪出去”。

## 先弄清代理组在哪一层

一条连接的去向分三步决定：规则命中 → 规则指向的代理组 → 组选出的节点。组的成员可以是节点、内置出站（如 `DIRECT`），也可以是**另一个代理组**，所以组可以嵌套。成员来源有两种：`proxies` 直接列名称，`use` 引入[代理集合](/config/proxy-providers/)。

## 类型对比

| 类型 | 行为 | 由谁决定 | 适合 |
| --- | --- | --- | --- |
| `select` | 在成员里手动指定一个；未指定时用第一个 | 你，通过客户端、面板或 API | 需要明确控制出口 |
| `url-test` | 根据健康检查的延迟结果自动选择，`tolerance` 是切换容差（毫秒） | 内核 | 一组等价节点里想用延迟低的 |
| `fallback` | 当前节点超时时，按成员顺序换到第一个可用节点 | 内核 | 节点有明确的主备顺序 |
| `load-balance` | 把请求分配给组内多个节点，方式由 `strategy` 决定 | 内核 | 想把连接分摊到多个节点 |
| `relay` | 上游文档保留了页面，但已标注弃用 | — | 新配置不要用，链式连接改用节点上的 `dialer-proxy` |

`load-balance` 的 `strategy` 有三种：`round-robin`（请求轮流分给不同节点）、`consistent-hashing`（相同目标地址走同一节点）、`sticky-sessions`（相同来源与目标地址走同一节点，缓存 10 分钟过期）。用 `round-robin` 时，同一个网站的多次请求可能来自不同出口，对会校验来源地址的服务不友好。`relay` 在你所用的版本里是否仍可工作，以该版本为准。

## 通用字段速查

| 字段 | 默认或单位 | 说明 |
| --- | --- | --- |
| `name` / `type` | 必填 | 名称含特殊符号时要加引号 |
| `proxies` | — | 引入节点或其他代理组 |
| `use` | — | 引入代理集合 |
| `url` | — | 健康检查的测试地址 |
| `interval` | 秒 | 不为 0 时启用定时检查 |
| `lazy` | `true` | 没有用到这个组时不做测试 |
| `timeout` | 毫秒 | 健康检查超时 |
| `max-failed-times` | 5 | 失败超过该次数触发一次强制检查 |
| `expected-status` | `*` | 期望的响应状态码，`*` 表示不做要求；可写 `200/302`、`400-503` |
| `filter` / `exclude-filter` | 关键词或正则 | `filter` 只作用于集合节点与 `include-all-proxies` 引入的节点 |
| `exclude-type` | 用 `\|` 分隔 | 按类型排除 |
| `include-all` 等 | `false` | `include-all`、`include-all-proxies`、`include-all-providers`，按名称排序引入；最后一项会使 `use` 失效 |
| `disable-udp` | — | 禁用该组的 UDP |
| `hidden` / `icon` | — | 经 API 返回给前端，是否生效取决于前端 |

组内的 `interface-name` 与 `routing-mark` 文档已标注弃用，应写在节点上。文档中还有 `default-selected`、`empty-fallback` 等字段，以你所用版本为准。

## 最小示例

```yaml
mixed-port: 7890
allow-lan: false
mode: rule
external-controller: 127.0.0.1:9090
secret: "<改成你自己的随机字符串>"

proxies:
  - name: "示例节点-A"
    type: ss
    server: "<你的服务器地址>"
    port: 443
    cipher: "<服务端使用的加密方式>"
    password: "<你的密码>"
  - name: "示例节点-B"
    type: ss
    server: "<你的服务器地址>"
    port: 443
    cipher: "<服务端使用的加密方式>"
    password: "<你的密码>"

proxy-groups:
  - name: "手动选择"
    type: select
    proxies:
      - "自动测速"
      - "示例节点-A"
      - "示例节点-B"
      - DIRECT
  - name: "自动测速"
    type: url-test
    proxies:
      - "示例节点-A"
      - "示例节点-B"
    url: "<你有权访问的检测地址>"
    interval: 300
    tolerance: 50
    lazy: true

rules:
  - MATCH,手动选择
```

“手动选择”是 `select` 组，成员里有另一个组“自动测速”、两个节点和 `DIRECT`；“自动测速”每 300 秒检查一次，`tolerance: 50` 表示 50 毫秒的切换容差。完整模板见 [proxy-groups-demo.yaml](/templates/files/proxy-groups-demo.yaml)。

## 健康检查会真实访问 url

健康检查不是本地计算：内核会经组内每个节点去请求 `url`，按响应时间与状态判断可用性。因此：

- 请填一个你有权访问、允许这种周期性请求的地址。上游文档的示例用的是公共的 204 检测地址，是否采用由你决定。
- `interval` 不要设得过小，节点多时请求量会成倍增加。
- 按上游文档的说明，组的 `url` **只检查 `proxies` 字段里的代理**，不检查经 `use` 引入的集合节点；后者由集合自己的 `health-check` 负责。

## 怎样看最终出口

规则只告诉你进了哪个组。要知道流量实际从哪里出去，必须沿着组一路展开，直到落在具体节点或内置出站上：

```text
示意，非真实流量

规则 MATCH
  └─ 手动选择（select，当前选中：自动测速）
       └─ 自动测速（url-test，当前选中：示例节点-A）
            └─ 示例节点-A → 最终出口
```

还有两点容易忽略。其一，`mode: global` 时不看规则，全部流量交给内置的 `GLOBAL` 组，需要在该组里选好出口；按文档，`GLOBAL` 默认包含所有代理组和节点，也可以在配置里自定义，面板与部分客户端按它的成员顺序排序。其二，一个组如果筛选不出任何节点，会回退到等效直连的 `COMPATIBLE`，表面上“能上网”，实际没有经过代理。

## 动手步骤

1. 画出自己配置里“规则 → 组 → 成员”的关系，标出哪些成员是组。
2. **图形客户端用户**：在客户端的代理组视图里查看每个组当前选中的成员，逐层展开。
3. **独立内核用户**：通过控制端点读取 `/proxies` 或 `/group`，查看各组的当前选中项。
4. 用[规则匹配模拟](/lab/rule-match/)确认某个域名命中的是哪条规则、指向哪个组。

## 预期结果

按上游文档，`GET /proxies` 返回的每个代理组应当带有 `all`（全部成员）与 `now`（当前选中的成员）字段，`load-balance` 类型没有 `now`；沿 `now` 逐层查下去应当得到与上面示意相同的链路。以上为按文档的描述，本站未运行验证。

## 常见错误

- **成员名写错**：`proxies` 里的名称必须与节点或组的 `name` 完全一致。
- **两个组互相包含**：嵌套不能成环，展开时永远到不了节点。
- **检查地址没替换占位符**：自动类的组拿不到延迟结果，无法做出选择。
- **`filter` 太严导致空组**：流量按 `COMPATIBLE` 直连，却没有任何报错。
- **以为组的 `url` 会检查集合节点**：见上一节的说明。

## 恢复与回退

`select` 组的手动选择默认会被保存（`profile.store-selected` 的源码默认值为 `true`），下次启动沿用；想回到初始状态，重新选回原来的成员即可。结构改坏时，用改动前的备份整份还原并重新加载。
