---
title: "Mihomo DNS 故障排查：先分清是哪个名字解析失败"
h1: "Mihomo DNS 故障：四类名字逐个定位"
description: "Mihomo DNS 故障的排查方法：先分清解析失败的是目标域名、代理节点域名、DNS 服务器自身域名还是资源下载域名，再对照各自的字段处理，并说明 198.18 地址、系统解析与 TUN 下 DNS 未接管的原因。"
section: troubleshooting
keyword: "Mihomo DNS 故障"
priority: P1
duration: 15
prereqs: ["/config/dns/"]
goals:
  - "能说出解析失败的是四类名字中的哪一类，以及它由哪个字段负责"
  - "知道 198.18.x.x 是 fake-ip 映射地址而不是故障"
  - "了解 TUN 下 DNS 未被接管的平台限制与系统层面的检查命令"
verify: source
sources: ["wiki-dns", "wiki-dns-diagram", "wiki-tun", "wiki-proxy-providers", "mihomo-src-config"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/config/dns/", "/config/dns/fake-ip/", "/config/dns/policy/", "/config/tun/", "/config/sniffer/", "/troubleshooting/no-network/", "/troubleshooting/tun/", "/lab/yaml-check/"]
quiz:
  - q: "在命令行里解析一个域名，得到 198.18.0.x 这样的地址，是不是 DNS 出了故障？"
    a: "不是。198.18.0.1/16 是源码中 fake-ip-range 的默认值，说明内核处于 fake-ip 模式并返回了映射地址。真正的解析发生在内核内部或代理端。"
  - q: "改了 dns.nameserver 却没有任何变化，最先应该检查什么？"
    a: "检查 dns.enable。源码默认值为 false，此时内核使用系统 DNS 解析，dns 段里的其他字段不起作用。"
  - q: "DNS 服务器写成了带域名的 DoH 地址，这个域名由谁来解析？"
    a: "由 default-nameserver 解析。按上游文档，default-nameserver 必须写 IP，专门用来解析其他 DNS 服务器的域名。"
---

Mihomo DNS 故障最容易让人原地打转，因为“解析失败”四个字背后可能是四个完全不同的名字，各自由不同的字段负责。改错了字段，现象不会有任何变化。本页先教你判断解析不了的到底是哪一类名字，再给出对应的确认方法，最后说明几种看起来像故障、其实是正常行为的情况。字段的完整含义在 [DNS 配置](/config/dns/) 页面，这里只讲现象与排查。

## 先确认现象：解析不了的是哪个名字

读你自己日志里的第一条解析错误，看它提到的是哪个域名，然后对号入座：

| 名字的类别 | 举例 | 由谁负责 | 出错时的典型表现 |
| --- | --- | --- | --- |
| 目标域名 | 你要访问的网站 | 先查 `nameserver-policy`，未命中用 `nameserver`（配置了 `fallback` 时并发查询再筛选） | 部分或全部网站打不开，内核本身运行正常 |
| 代理节点域名 | 节点 `server` 字段里的域名 | `proxy-server-nameserver`；不填则遵循 `nameserver-policy`、`nameserver` 与 `fallback` | 所有走代理的连接都失败，直连正常 |
| DNS 服务器自身的域名 | DoH、DoT 地址里的主机名 | `default-nameserver`，只能写 IP | 所有解析都失败，包括上面两类 |
| 资源下载域名 | 规则集合、代理集合、GEO 数据的下载地址 | 与普通域名一样解析；下载经哪个出站由 provider 的 `proxy` 字段指定 | 启动或更新时资源下载失败 |

还有一点容易忽略：按上游文档的解析流程，域名规则命中代理时，域名会直接交给代理端，本地并不解析。所以“走代理的网站打不开”通常不是本地 DNS 的问题，应当先看节点域名这一类。

## 分层排查：现象对照表

| 现象 | 可能层次 | 怎么确认 | 处理 |
| --- | --- | --- | --- |
| 解析结果是 `198.18.x.x` | 不是故障 | `enhanced-mode` 是否为 `fake-ip` | 无需处理；个别域名需要真实地址时见 [fake-ip](/config/dns/fake-ip/) |
| 改了 `dns` 段却没有变化 | DNS 模块未启用 | `dns.enable` 是否为 `true` | 启用后再验证，并自己写明 `nameserver` |
| 所有域名都解析失败 | DNS 服务器域名或上游不可达 | `default-nameserver` 是否为可达的 IP；`nameserver` 是否写错 | 逐项核对，先换成一条最简单的 IP 形式服务器做对照 |
| 直连正常，走代理的全部失败 | 节点域名 | 日志中解析失败的是否为节点的域名 | 配置 `proxy-server-nameserver` |
| 只有某一类域名结果不对 | 解析策略 | 该域名是否被 `nameserver-policy` 的某个键匹配 | 见[解析策略](/config/dns/policy/) |
| 开了 TUN，系统仍在用原来的 DNS | DNS 未被接管 | `dns-hijack` 与平台限制 | 见下文 |
| 关闭内核后解析结果还是旧的 | 缓存 | 清除系统与浏览器缓存后重试 | 见“系统层面的检查” |

## 各层的处理办法

### 先确认 DNS 模块是否启用

上游文档写明 `dns.enable` 为 `false` 时使用系统 DNS 解析，而源码默认值正是 `false`。这时出现解析问题，要去查操作系统的 DNS 设置，而不是 `dns` 段。

> **注意**：启用 `dns.enable: true` 而不写 `nameserver` 时，内核会使用内置的公共 DNS 服务器，也就是向第三方发起查询。请明确写出你自己信任的服务器。

下面的片段只用来说明三个字段各管什么，占位符请换成你自己的选择：

```yaml
dns:
  enable: true
  default-nameserver:
    - "<只能写 IP 的 DNS 服务器>"      # 解析其他 DNS 服务器的域名
  nameserver:
    - "<你信任的 DNS 服务器>"          # 解析目标域名
  proxy-server-nameserver:
    - "<用于解析节点域名的 DNS 服务器>"  # 只解析代理节点的域名
```

### 避免循环依赖

如果让 DNS 查询本身经过代理（服务器地址后附加代理名，或开启 `respect-rules`），而节点的域名又要靠这台 DNS 解析，就会互相等待。上游文档明确要求这种情况下配置 `proxy-server-nameserver`，并且 `respect-rules` 需要与它同时使用。排查时先去掉“DNS 走代理”的设置，确认基础解析正常后再加回。

### 资源下载失败

规则集合与代理集合的 `proxy` 字段指定“经过哪个代理下载”。显式写出来可以让行为确定，例如写成 `DIRECT`。

> **未核验**：不写 `proxy` 时下载走哪条路径、GEO 数据文件经哪个出站下载，本站未在源码中逐项核对，请以你所用版本的行为为准。

### TUN 下 DNS 没有被接管

`dns-hijack` 的作用是把匹配的 DNS 请求导入内核的 DNS 模块，前提是 `dns.enable` 已经开启。上游文档给出了两条平台警告：

- 在 macOS 与 Windows 上，无法自动劫持发往局域网的 DNS 请求。系统 DNS 指向路由器等局域网地址时，查询可能绕过内核。
- 在 Android 上，开启“私人 DNS”后无法自动劫持 DNS 请求。

文档还提到 `strict-route` 在 Windows 上会添加防火墙规则以阻止多宿主解析行为造成的泄露，同时可能带来副作用，详见 [TUN 无法启动](/troubleshooting/tun/)。

### 系统层面的检查

下面都是操作系统自带的工具，用来查看系统当前使用的 DNS 服务器，以及从系统视角解析一个域名的结果。

```powershell
# Windows
ipconfig /all
Resolve-DnsName example.com
ipconfig /flushdns      # 清除系统 DNS 缓存
```

```bash
# Linux（使用 systemd-resolved 的发行版）
resolvectl status
# macOS
scutil --dns
```

浏览器有自己的 DNS 缓存，并且可能启用了内置的安全 DNS 功能，这会让它绕过系统解析。排查期间建议换用命令行工具，或者重启浏览器后再试。

## 仍未解决时该收集什么

- 解析失败的域名属于四类中的哪一类。
- `dns` 段的完整内容，以及是否启用 TUN。
- 第一条解析错误所在的日志片段。
- 系统层面的检查结果：当前 DNS 服务器是谁、同一个域名的解析结果。

> **安全提示**：分享前脱敏。把节点域名、服务器地址、订阅地址替换为占位符；日志里会出现你访问过的域名，按需删减；局域网地址与设备名也建议隐去。

## 恢复与回退

1. 把 `dns` 段恢复为修改前的版本；没有备份时，可以先设为 `dns.enable: false`，回到系统解析这一基线。
2. 重新加载配置后，清除系统 DNS 缓存并重启浏览器。
3. 关闭 TUN，确认系统 DNS 设置已恢复为原值。
4. 基线正常后再逐个字段加回，每加一项只验证一个域名。
