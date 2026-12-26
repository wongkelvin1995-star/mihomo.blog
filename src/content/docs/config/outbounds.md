---
title: "Mihomo 代理协议与出站节点：proxies 通用字段"
h1: "Mihomo 代理协议：出站节点的通用字段与内置出站"
description: "介绍 Mihomo 代理协议在配置里的写法：proxies 的通用字段 name、type、server、port、udp、ip-version、dialer-proxy，内置出站 DIRECT、REJECT、PASS 的含义，以及上游文档列出的出站类型清单与证书校验注意事项。"
section: config
keyword: "Mihomo 代理协议"
priority: P1
duration: 20
prereqs: ["/config/yaml/", "/config/inbounds/"]
goals:
  - "读懂 proxies 里一个节点的通用字段"
  - "区分 DIRECT、REJECT、REJECT-DROP、PASS、COMPATIBLE 五个内置出站"
  - "知道 udp 默认关闭会带来什么影响"
  - "遇到证书错误时不用 skip-cert-verify 绕过"
verify: source
sources: ["wiki-proxies", "meta-docs", "wiki-rules", "wiki-api"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/config/proxy-providers/", "/config/proxy-groups/", "/config/rules/", "/troubleshooting/no-network/"]
quiz:
  - q: "一个节点没有写 udp 字段，它能转发 UDP 吗？"
    a: "按上游文档，udp 默认为 false，即不允许 UDP 通过该节点；文档同时注明 TUIC 等基于 UDP 的协议以及 direct、dns 类型默认开启。"
  - q: "REJECT 与 REJECT-DROP 有什么不同？"
    a: "两者都拦截请求。按上游文档，REJECT-DROP 会静默抛弃请求，而不是明确地拒绝。"
  - q: "连接节点时提示证书校验失败，为什么不应该写 skip-cert-verify: true？"
    a: "跳过校验后，内核不再确认对端是不是你要连的服务器，链路上的第三方就有机会冒充它。应当核对 sni 或 servername、系统时间和服务端证书。"
---

Mihomo 代理协议的配置都写在 `proxies` 里：每一项描述一个出站节点，即流量离开本机后要交给的那台服务器，以及用哪种协议与它通信。这一页讲各协议共用的通用字段、五个内置出站，并列出上游文档里有哪些出站类型。读完后你应当能看懂任意一个节点的公共部分，并知道专有字段该去哪里查。

## 先弄清出站是什么

配置里有三个容易混的层次：**节点**（`proxies` 里的一项，或代理集合提供的一项）、**代理组**（在若干节点之间做选择，见[代理组](/config/proxy-groups/)）、**规则**（决定某条连接交给哪个组或节点）。本页只讲第一层。

本站不提供任何节点或订阅。示例中的服务器地址与密码都是占位符，请只连接你自己搭建、或已获授权使用的服务器。

## 通用字段速查

| 字段 | 是否必填 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `name` | 必填 | — | 节点名称，不可重复；代理组与规则靠它引用 |
| `type` | 必填 | — | 节点类型，即使用的协议 |
| `server` | 必填 | — | 服务器的域名或 IP |
| `port` | 必填 | — | 服务器端口 |
| `udp` | 可选 | `false` | 是否允许 UDP 通过该节点 |
| `ip-version` | 可选 | `dual` | `dual` / `ipv4` / `ipv6` / `ipv4-prefer` / `ipv6-prefer`，影响 `server` 为域名时使用哪类地址 |
| `dialer-proxy` | 可选 | — | 填一个节点或代理组的名称，当前节点经由它建立连接 |
| `interface-name` | 可选 | — | 从指定网卡发起连接 |
| `routing-mark` | 可选 | — | 发起连接时附加的路由标记 |
| `tfo` / `mptcp` | 可选 | — | TCP Fast Open 与多路径 TCP，仅对 TCP 生效 |
| `smux` | 可选 | — | 多路复用，仅限使用 TCP 传输的协议 |

以上取自上游文档的通用字段页。各类型还有自己的专有字段（加密方式、密码、UUID、传输层与 TLS 选项等），**以上游文档对应协议页面为准**，本页不逐个展开。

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
    udp: false
    ip-version: dual

proxy-groups:
  - name: "手动选择"
    type: select
    proxies:
      - "示例节点-A"
      - DIRECT

rules:
  - MATCH,手动选择
```

`name` 到 `port` 四行是所有类型都要写的；`cipher` 与 `password` 是 `ss` 类型的专有字段；`udp`、`ip-version` 写的是默认值，可以省略。占位符不替换就无法连接，这是有意为之。

## 内置出站

| 名称 | 行为 |
| --- | --- |
| `DIRECT` | 直连，数据直接从本机出站 |
| `REJECT` | 拒绝，拦截该请求 |
| `REJECT-DROP` | 同为拒绝，但静默抛弃请求 |
| `PASS` | 绕过：跳过当前命中的规则，继续匹配后面的规则 |
| `COMPATIBLE` | 代理组筛选不出任何节点时出现，等效于 `DIRECT` |

它们不需要在 `proxies` 里定义，可以直接写进规则或代理组。文档另外列有 `PASS-RULE`，与子规则配合使用，是否可用以你所用版本为准。请留意 `COMPATIBLE`：一个代理组如果因为筛选条件写错而变空，流量会按直连处理，而不是报错。

## 上游文档列出的出站类型

按文档目录中的页面，`type` 可取的类型有：

- 常见代理协议：`ss`、`ssr`、`vmess`、`vless`、`trojan`、`snell`、`anytls`、`mieru`、`sudoku`、`trusttunnel`、`http`、`socks5`、`ssh`
- 基于 QUIC 或 UDP 的协议：`hysteria`、`hysteria2`、`tuic`、`shadowquic`、`masque`
- 组网与隧道类：`wireguard`、`openvpn`、`tailscale`、`zerotier`、`easytier`
- 功能型出站：`direct`、`dns`、`rematch`

> **注意**：上游文档针对 Alpha 分支。上面的清单来自文档目录，本站没有逐个确认它们在稳定版 v1.19.35 中是否都可用，以你所用版本为准。

## 遇到这些情况该看哪个字段

| 情况 | 该看的字段 | 说明 |
| --- | --- | --- |
| 依赖 UDP 的应用不工作 | `udp` | 默认 `false`，且需要服务端支持。按规则页说明，UDP 请求遇到不支持 UDP 的节点会继续向下匹配，最终可能落到别的出口 |
| 服务器域名同时有 IPv4 与 IPv6 地址 | `ip-version` | 用 `ipv4` 或 `ipv4-prefer` 固定倾向 |
| 想让节点 A 经由节点 B 连接 | `dialer-proxy` | 在 A 上填 B 或某个代理组的名称 |
| 多网卡机器要指定出口 | `interface-name` | 写在节点上 |
| 提示证书校验失败 | `sni` / `servername`、`fingerprint` | 核对服务器名、系统时间与证书；不要用下面的反例 |

> **安全提示**：`skip-cert-verify: true` 会跳过证书验证。此后内核不再确认对端身份，链路上的第三方有机会冒充服务器并读到流量。它只应作为“不建议”的反例出现，本站所有示例都不使用。

## 动手步骤

1. **图形客户端用户**：节点通常来自导入的配置文件或代理集合，不需要手写。在客户端里查看节点列表，确认类型与名称，不必改动。
2. **独立内核用户**：在 `proxies` 下按“四个必填字段加专有字段”的顺序写入节点，专有字段照上游文档对应页面填写。
3. 把节点名加入某个代理组，再让规则指向该组。
4. 重新加载配置，查看内核是否报出字段缺失或类型不认识的错误。

## 预期结果

按上游文档，`GET /proxies` 返回的列表里应当出现这个节点，并带有 `type`、`udp` 等公共字段；通过该节点建立连接时，连接信息的代理链路里应当能看到它的名称。这是按文档的描述，本站没有连接过任何服务器，不对可用性作判断。

## 常见错误

- **`name` 重复**：名称必须唯一，重名时引用会出错。
- **代理组或规则引用了不存在的名称**：大小写、空格、全角与半角符号都要完全一致。
- **`type` 写成协议的俗称**：以文档示例里的值为准，例如 SOCKS 页面的示例写的是 `socks5`。
- **只写了通用字段**：缺少该类型必需的专有字段。
- **占位符没有替换**：`<你的服务器地址>` 不是可解析的地址。

## 恢复与回退

删除新增的节点时，要同时把它从所有代理组和规则里移除，否则会留下悬空引用。改动前备份配置，出错时整份还原并重新加载。
