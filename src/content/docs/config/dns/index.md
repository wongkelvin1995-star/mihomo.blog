---
title: "Mihomo DNS 配置：字段默认值与解析路径"
h1: "Mihomo DNS 配置：字段、服务器写法与解析路径"
description: "按 v1.19.35 源码默认值整理 Mihomo DNS 配置各字段的速查表，说明 DNS 服务器地址的几种写法，用一张简化示意讲清一次解析会经过 nameserver-policy、nameserver 与 fallback 中的哪些环节，并提示内置公共 DNS 的隐私影响。"
section: config
keyword: "Mihomo DNS 配置"
priority: P0
duration: 25
prereqs: ["/config/yaml/", "/config/rules/"]
goals:
  - "知道 dns 模块默认关闭，以及开启后不写 nameserver 会发生什么"
  - "能查到 dns 各字段的默认值与作用"
  - "能区分目标域名、DNS 服务器域名、代理节点域名三类解析"
  - "能按简化路径说出一次解析由哪个字段决定"
applies: "Mihomo v1.19.35（稳定版）"
verify: source
sources: ["wiki-dns", "wiki-dns-diagram", "wiki-dns-type", "wiki-syntax", "mihomo-src-config"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/config/dns/fake-ip/", "/config/dns/policy/", "/config/tun/", "/config/sniffer/", "/troubleshooting/dns/"]
quiz:
  - q: "只写 dns.enable: true，不写 nameserver，内核会用什么服务器解析？"
    a: "会使用源码内置的默认值，它们是第三方公共 DNS 服务。也就是说你的查询会发往这些服务器，除非自己写明 nameserver。"
  - q: "一个域名命中了域名类规则并交给代理，本地还会解析它吗？"
    a: "按上游文档的流程，不会。域名会直接交给代理，由代理一侧去解析。"
  - q: "default-nameserver 是用来解析什么的？"
    a: "用来解析其他 DNS 服务器地址里的域名（例如 DoH 地址中的主机名），所以它自己只能写 IP。"
  - q: "为什么 listen 不建议照抄文档示例里的 0.0.0.0？"
    a: "0.0.0.0 表示在所有网卡上监听，局域网里的其他设备也能把查询发给你的内核。只给本机用时应写 127.0.0.1。"
---

Mihomo DNS 配置决定内核自己怎样把域名变成 IP，也决定规则匹配时用到的解析结果从哪里来。本页给出 `dns` 各字段的默认值速查、服务器地址的写法和一条简化的解析路径。读完后你能判断“这一次解析是谁发起的、发给了谁”，并避开两个常见的隐私与暴露问题。

## 先弄清 DNS 模块管什么

- **默认关闭。** `dns.enable` 在 v1.19.35 源码里默认是 `false`。按上游文档，为 `false` 时使用系统 DNS 解析。
- **开启不等于“更安全”。** 它只是把解析交给内核按你的配置去做，结果好坏取决于你填的服务器。
- **显示的地址不等于连接成功。** 解析出一个 IP 只说明 DNS 这一步有结果。域名规则命中代理时，本地甚至不解析；[fake-ip](/config/dns/fake-ip/) 模式下看到的还是保留网段的地址。判断能否连通要看连接本身。

> **安全提示**：只要写了 `dns.enable: true` 而没有自己写 `nameserver`，内核就会使用源码内置的默认服务器：`nameserver` 为 `https://doh.pub/dns-query` 与 `tls://223.5.5.5:853`，`default-nameserver` 为 `114.114.114.114`、`223.5.5.5`、`8.8.8.8`、`1.0.0.1`。它们都是第三方公共解析服务，你查询的域名会发给这些服务器。这里列出它们是为了说明默认行为，不是推荐。

内核里的“解析”其实有三类，对应不同字段：

| 解析的对象 | 由哪个字段负责 | 说明 |
| --- | --- | --- |
| 你要访问的目标域名 | `nameserver-policy` → `nameserver` → `fallback` | 本页与 [nameserver-policy](/config/dns/policy/) 的主题 |
| DNS 服务器地址里的域名 | `default-nameserver` | 只能写 IP，否则无从起步 |
| 代理节点的服务器域名 | `proxy-server-nameserver` | 不写则沿用第一行的那套配置 |

## 字段速查

| 字段 | 默认值（v1.19.35 源码） | 作用 |
| --- | --- | --- |
| `enable` | `false` | 是否启用内核 DNS 模块 |
| `listen` | 无 | 对外提供 DNS 服务的监听地址，支持 UDP 与 TCP |
| `ipv6` | `false` | 是否解析 IPv6；为 `false` 时对 AAAA 查询回应空结果 |
| `enhanced-mode` | `redir-host` | 取 `fake-ip` 或 `redir-host` |
| `fake-ip-range` | `198.18.0.1/16` | fake-ip 使用的地址段 |
| `fake-ip-filter` | 三个微软连通性检测主机名 | 这些域名不使用 fake-ip |
| `fake-ip-filter-mode` | `blacklist` | 取 `blacklist`、`whitelist` 或 `rule` |
| `use-hosts` | `true` | 是否回应配置里的 `hosts` |
| `use-system-hosts` | `true` | 是否查询系统 hosts |
| `default-nameserver` | 四个公共 DNS 的 IP | 解析其他 DNS 服务器的域名，只能写 IP |
| `nameserver` | 两个公共加密 DNS | 默认的解析服务器 |
| `fallback` | 无 | 后备解析服务器；配置后默认启用 `fallback-filter` |
| `fallback-filter` | `geoip: true`、`geoip-code: CN` | 决定采用 `nameserver` 还是 `fallback` 的结果 |
| `nameserver-policy` | 无 | 按域名指定服务器，优先于 `nameserver` 与 `fallback` |
| `proxy-server-nameserver` | 无 | 只用来解析代理节点的域名 |
| `direct-nameserver` | 无 | 用于直连出口的域名解析 |
| `respect-rules` | `false` | 让 DNS 连接遵守路由规则，需同时配置 `proxy-server-nameserver` |
| `cache-algorithm` | 上游文档：`lru` | 缓存算法，可选 `lru` 或 `arc` |
| `prefer-h3` | `false` | DoH 优先使用 HTTP/3 |

`cache-algorithm` 在源码默认配置里没有显式赋值，“默认 `lru`”取自上游文档。

## 服务器地址写法

| 类型 | 写法示例 | 源码里的默认端口 |
| --- | --- | --- |
| UDP | `192.0.2.53` 或 `udp://192.0.2.53` | 53 |
| TCP | `tcp://192.0.2.53` | 53 |
| DNS over TLS | `tls://dns.example.com` | 853 |
| DNS over HTTPS | `https://dns.example.com/dns-query` | 443 |
| DNS over QUIC | `quic://dns.example.com` | 853 |
| 系统 DNS | `system` | — |
| DHCP 下发的 DNS | `dhcp://网卡名` | — |
| 固定返回码 | `rcode://name_error` 等 | — |

表中地址都是文档保留段与示例域名，不能直接使用。`rcode://` 用来让匹配的查询直接得到某个响应码，取值有 `success`、`format_error`、`server_failure`、`name_error`、`not_implemented`、`refused`。

## 最小示例

```yaml
mixed-port: 7890
allow-lan: false

dns:
  enable: true
  listen: 127.0.0.1:1053      # 只给本机用；不需要对外提供 DNS 服务可以整行删掉
  ipv6: false
  enhanced-mode: redir-host
  default-nameserver:
    - "<你信任的 DNS 服务器 IP>"
  nameserver:
    - "<你选择并信任的 DoH 地址>"
```

- `listen` 写 `127.0.0.1`。上游文档示例里是 `0.0.0.0:1053`，那会在所有网卡上监听，局域网其他设备也能向你的内核查询。
- `nameserver` 明确写出来，就不会落到内置的公共服务器上。想沿用操作系统的设置，可以写 `system`。
- 占位符需要换成真实地址才能通过配置检查。字段全貌可对照站内模板 [dns-fields-demo.yaml](/templates/files/dns-fields-demo.yaml)。

## 解析路径（简化示意）

下面是对上游流程图要点的重新表述，只画主干。

```text
带域名的请求进入规则匹配
│
├─ ① 先命中域名类规则
│     ├─ 策略是代理 → 把域名原样交给代理，本地不解析
│     └─ 策略是直连 → 本地解析后连接
│                     （配置了 direct-nameserver 时由它解析）
│
└─ ② 走到目标 IP 类规则（且未被 no-resolve 跳过）→ 触发解析
      ├─ nameserver-policy 有匹配项 → 用该项指定的服务器
      └─ 否则 → 用 nameserver
                 └─ 若配置了 fallback：两边并发查询，
                    再由 fallback-filter 决定采用哪一边的结果
      得到 IP 后继续匹配规则：
      ├─ 命中代理 → 仍然把域名交给代理
      └─ 命中直连 → 用这个 IP 直接连接
                    （配置了 direct-nameserver 时由它重新解析）
```

简化示意，非真实流量；完整流程以上游文档为准。由此可以得到两个实用结论：把域名规则写在 IP 规则之前，可以减少本地解析；“某个域名解析不出来”要先分清它属于上表三类解析中的哪一类。

## 动手步骤

**图形客户端用户**

1. 先确认客户端是否已经替你生成了 `dns` 段。客户端如果有自己的 DNS 设置，可能改写配置文件里的同名字段，是否如此以客户端文档为准。
2. 通过客户端的设置或[覆写](/config/override/)入口修改，改之前[备份](/course/update-backup/)。
3. 改完后核对实际生效的配置里 `nameserver` 是不是你写的那几项。

**独立内核用户**

1. 备份 `config.yaml`。
2. 加入上面的 `dns` 段，把占位符换成你选择并信任的服务器。
3. 用 `mihomo -t -d <你的配置目录>` 检查配置（可执行文件名以你下载的为准），通过后再重载。

## 预期结果

按上游文档与源码，应当：配置检查不报 DNS 相关错误；内核只在 `127.0.0.1:1053` 监听 DNS；查询只发往你写在 `nameserver` 里的服务器。本站没有启动过内核，也没有抓包确认查询去向，以上是按源码逻辑的推断。

## 常见错误

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 报 `NameServer cannot be empty` | 启用了 DNS，但把 `nameserver` 写成了空列表 | 至少写一项，或删掉这个键使用默认值 |
| 报 `default nameserver should be pure IP` | `default-nameserver` 里写了域名 | 改成 IP，或 `system` |
| 报 `respect-rules` 相关错误 | 开了 `respect-rules` 却没有 `proxy-server-nameserver` | 两者一起配置，见 [nameserver-policy](/config/dns/policy/) |
| 报 `unsupport scheme` | 服务器地址的协议前缀写错 | 对照“服务器地址写法”一表 |
| 局域网设备能向本机查询 DNS | `listen` 绑定了 `0.0.0.0` | 改为 `127.0.0.1` |

报错关键字取自 v1.19.35 源码。现象层面的排查见 [DNS 排错](/troubleshooting/dns/)。

## 恢复与回退

- 把 `dns.enable` 改回 `false`，或删掉整个 `dns` 段并重载，内核即回到使用系统 DNS 的默认状态。
- 如果同时开着 [TUN](/config/tun/)，建议先关 TUN 再关内核 DNS：TUN 的 `dns-hijack` 是把 DNS 请求导入内核 DNS 模块的。
- 用覆写改的，停用那段覆写即可；用备份文件换回也可以。
