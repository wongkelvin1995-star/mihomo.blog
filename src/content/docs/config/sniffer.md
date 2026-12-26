---
title: "Mihomo sniffer 域名嗅探：字段、限制与取舍"
h1: "Mihomo sniffer：域名嗅探的字段与边界"
description: "说明 Mihomo sniffer 域名嗅探解决什么问题、支持哪三种协议，逐项解释 sniff、override-destination、force-dns-mapping、parse-pure-ip 等字段，指出源码默认值与上游文档示例的差异，并列出嗅探做不到的事和关闭方法。"
section: config
keyword: "Mihomo sniffer"
priority: P1
duration: 15
prereqs: ["/config/rules/", "/config/dns/"]
goals:
  - "能说清嗅探解决的是“连接只有 IP、没有域名”的问题"
  - "能读懂 sniffer 段的各个字段，并显式写出 override-destination"
  - "知道嗅探只支持 HTTP、TLS、QUIC，以及它取不到域名的情况"
  - "能判断自己的场景是否需要开启嗅探"
applies: "Mihomo v1.19.35（稳定版）"
verify: source
sources: ["wiki-sniff", "wiki-syntax", "wiki-dns", "mihomo-src-config"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/config/rules/", "/config/dns/fake-ip/", "/config/tun/", "/troubleshooting/rule-not-matched/"]
quiz:
  - q: "sniffer 支持从哪几种协议里取域名？"
    a: "只支持 HTTP、TLS、QUIC 三种。其他协议的连接嗅探不到域名。"
  - q: "override-destination 在 v1.19.35 源码里的默认值是什么？为什么建议显式写出？"
    a: "源码默认 true，而上游文档的示例里写的是 false。两处不一致，显式写出可以避免依赖你没有确认过的默认行为。"
  - q: "只用系统代理、程序把域名直接发给代理端口时，需要开嗅探吗？"
    a: "通常不需要。这种情况下内核已经拿到域名，域名规则可以直接匹配。"
---

Mihomo sniffer（域名嗅探）用来给“只有 IP、没有域名”的连接补上域名，让域名类规则有机会命中。本页说明它能从哪些协议里取域名、各字段的含义与默认值，以及它做不到的事。读完后你能判断自己的场景要不要开嗅探，并写出一份含义明确的配置。

## 先弄清嗅探解决什么问题

域名类规则要比较的是域名。但有些连接到达内核时只带着目标 IP，例如程序自己解析完域名再直接连 IP，又经 [TUN](/config/tun/) 或透明代理进入内核。这时 `DOMAIN-SUFFIX` 之类的规则无从比较，只能落到 IP 规则或 `MATCH`。

嗅探的做法是读取连接开头的少量数据，从里面取出域名：

- HTTP：请求里的 Host
- TLS：握手里的 SNI
- QUIC：握手里的同类信息

按上游文档，嗅探**只支持这三种协议**。它默认关闭：`sniffer.enable` 在 v1.19.35 源码里是 `false`。

## 字段速查

| 字段 | 默认值（v1.19.35 源码） | 作用 |
| --- | --- | --- |
| `enable` | `false` | 是否启用嗅探 |
| `sniff` | 空 | 按协议设置：键为 `HTTP`、`TLS`、`QUIC`，每项可写 `ports` 与本协议的 `override-destination` |
| `override-destination` | `true` | 是否用嗅探到的域名作为实际访问目标 |
| `force-dns-mapping` | `true` | 对 `redir-host` 类型识别的流量强制嗅探 |
| `parse-pure-ip` | `true` | 对所有未获取到域名的流量强制嗅探 |
| `force-domain` | 空 | 强制嗅探的域名列表，使用域名通配符 |
| `skip-domain` | 空 | 跳过嗅探的域名列表，使用域名通配符 |
| `skip-src-address` | 空 | 跳过嗅探的来源 IP 段 |
| `skip-dst-address` | 空 | 跳过嗅探的目标 IP 段 |

三点需要留意：

- **`override-destination` 的默认值有出入。** 源码默认配置里是 `true`，上游文档正文也写“默认为 true”，但文档的示例配置里顶层写的是 `false`、只在 `HTTP` 下写 `true`。照抄示例与什么都不写，得到的行为不同。建议总是显式写出你想要的值。
- **协议级设置覆盖全局。** 按源码，`sniff` 下某个协议写了 `override-destination`，就以它为准；没写则沿用顶层的值。
- **`sniff` 为空时没有协议可嗅探。** 按 v1.19.35 源码的解析逻辑，只写 `enable: true` 而不列出协议，不会登记任何嗅探器（旧式的 `sniffing` 写法已被标为弃用）。

## 最小示例

```yaml
mixed-port: 7890
allow-lan: false

sniffer:
  enable: true
  override-destination: false   # 显式写出：嗅探结果只用于匹配，不改写访问目标
  force-dns-mapping: true
  parse-pure-ip: true
  sniff:
    HTTP:
      ports: [80, 8080]
    TLS:
      ports: [443]
    QUIC:
      ports: [443]
  skip-domain:
    - "+.lan.test"
  skip-dst-address:
    - "192.0.2.0/24"
```

- `ports` 支持端口范围写法，例如 `8000-8100`。只列你确实需要的端口。
- `override-destination: false` 时，嗅探到的域名用来让规则命中，连接仍然发往原来的 IP；设为 `true` 则把域名作为实际访问目标，再由出站去解析或交给代理。这是对字段说明的展开，本站没有运行验证两种取值下的实际连接行为。
- `skip-domain` 与 `skip-dst-address` 用来排除不希望被嗅探结果影响的目标，例如局域网设备。

## 要不要开：按场景判断

| 场景 | 内核是否已经有域名 | 是否需要嗅探 |
| --- | --- | --- |
| 只用系统代理，程序把域名直接发给代理端口 | 有 | 通常不需要 |
| TUN 加 [fake-ip](/config/dns/fake-ip/)，程序经内核 DNS 解析 | 有，内核可由占位地址还原域名 | 多数连接不需要；程序绕过内核 DNS 直连 IP 时才用得上 |
| TUN 或透明代理加 `redir-host` | 靠“解析结果 → 域名”的映射推回，多个域名共用 IP 时可能不准 | 常见搭配，对应 `force-dns-mapping` |
| 程序用自带的加密 DNS 解析后直连 IP | 没有 | 需要，对应 `parse-pure-ip`；否则域名规则无法命中 |
| 目标本来就没有域名（按 IP 访问的设备） | 没有，也嗅探不到 | 不需要，写 IP 规则 |

这张表是编辑组依据字段语义整理的判断思路，不是运行结果。

## 嗅探做不到的事

- **三种协议之外取不到。** 其他协议或自定义协议的连接里没有它能识别的域名字段。
- **加密的 SNI 取不到真实域名。** 启用了 ECH 的 TLS 连接，握手里公开的名称不是真实目标。
- **非标准端口要自己列出。** 不在 `ports` 里的端口不会被嗅探。
- **嗅探到的域名不一定等于真实目标。** Host 与 SNI 是客户端自己填的，可以与连接的 IP 无关。开启 `override-destination` 时，访问目标会跟着这个名称走，所以对来源不可信的流量要谨慎。
- **它不解决 DNS 问题。** 域名解析失败、解析到错误地址，要回到 [DNS 配置](/config/dns/)排查。

## 动手步骤

**图形客户端用户**

1. 在客户端文档里确认它是否有嗅探开关，以及开关对应配置里的哪些字段。
2. 需要细调字段时，用[覆写](/config/override/)入口写入 `sniffer` 段，改动前先备份。

**独立内核用户**

1. 备份 `config.yaml`，加入上面的示例。
2. 用 `mihomo -t -d <你的配置目录>` 检查配置（可执行文件名以你下载的为准），通过后重载。

**验证思路（两类用户相同）**

1. 先不开嗅探，找一条在连接列表里只显示 IP、并且落到了 `MATCH` 的连接，记下来。
2. 开启嗅探，让同一个程序再发起一次同样的访问。
3. 对比两次：连接是否带上了域名，命中的规则是否变成了你期望的域名规则。
4. 再抽查一个局域网设备的访问，确认它没有因为嗅探而改变走向。

## 预期结果

按上游文档与源码，应当：配置检查通过；原本只有 IP 的 HTTP、TLS、QUIC 连接在连接列表里带上域名，并能命中域名类规则。本站没有运行验证，实际能否取到域名还取决于连接所用的协议与端口。

## 常见错误

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 加载时报 `not find the sniffer[名称]` | `sniff` 下的协议名不是 `HTTP`、`TLS`、`QUIC` | 改正协议名 |
| 开了嗅探，连接仍然只有 IP | 协议不在支持范围、端口没列在 `ports` 里，或 `sniff` 为空 | 逐项核对 |
| 开启后某些连接的目标变了 | `override-destination` 为 `true`，用嗅探到的域名替换了目标 | 显式设为 `false`，或把相关域名加入 `skip-domain` |
| 局域网设备访问异常 | 嗅探结果让它命中了别的规则 | 用 `skip-dst-address` 或 `skip-src-address` 排除 |

报错文字取自 v1.19.35 源码。规则层面的排查见[规则不生效排查](/troubleshooting/rule-not-matched/)。

## 恢复与回退

- 把 `sniffer.enable` 改回 `false`，或删除整个 `sniffer` 段并重载，即回到源码默认的关闭状态。
- 嗅探不修改系统设置，关闭后不需要清理路由或缓存。
- 只想缩小影响而不完全关闭时，先把 `override-destination` 设为 `false`，再逐个协议地从 `sniff` 里移除。
