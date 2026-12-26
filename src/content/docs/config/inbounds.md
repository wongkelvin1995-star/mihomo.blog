---
title: "Mihomo 代理端口怎么配：mixed-port 与入站方式对照"
h1: "Mihomo 代理端口与入站：五种端口怎么选"
description: "讲清 Mihomo 代理端口 port、socks-port、mixed-port、redir-port、tproxy-port 各自接受的协议与平台限制，说明端口没有默认值、不写就不监听，并用对照表帮你在端口、listeners 与 TUN 之间做选择。"
section: config
keyword: "Mihomo 代理端口"
priority: P1
duration: 15
prereqs: ["/config/yaml/", "/config/general/"]
goals:
  - "区分五种端口字段接受的协议与平台限制"
  - "知道端口字段没有默认值，并为自己的用法选出合适的入站"
  - "理解程序要怎样才会把流量交给本机端口"
verify: source
sources: ["wiki-port", "meta-docs", "mihomo-src-config", "wiki-general"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/config/tun/", "/config/general/", "/troubleshooting/port-conflict/", "/troubleshooting/no-network/"]
quiz:
  - q: "配置里一个端口字段都没写，内核会监听 7890 吗？"
    a: "不会。按 v1.19.35 源码，端口类字段没有默认值，不写就不监听。7890 只是示例里常见的数字。"
  - q: "redir-port 和 tproxy-port 的主要差别是什么？"
    a: "按上游文档，redir-port 适用于 Linux（含 Android）与 macOS，只能处理 TCP；tproxy-port 只适用于 Linux（含 Android），可以处理 TCP 与 UDP。"
  - q: "开了 mixed-port，为什么有的程序仍然不走代理？"
    a: "端口只是被动等待连接。程序必须自己或依照系统代理设置把请求发到这个端口；不理会代理设置的程序不会经过它，这类情况才需要考虑 TUN。"
---

Mihomo 代理端口是内核接收流量最常用的入口：程序把请求发到本机的某个端口，内核再按规则决定怎么转发。这一页说明五个端口字段各自接受什么协议、受什么平台限制，以及它们与 `listeners`、TUN 的分工。读完后你应当能为自己的用法选出合适的入站方式，并知道程序“没走代理”时该先查哪里。

## 先弄清入站是什么

入站指内核从哪里接收流量。按上游文档，共有三种方式：顶层的**代理端口**字段、**TUN**、以及 `listeners`。其中代理端口最简单，适合只需要一组固定端口的配置。

有两点要先记住。第一，按 v1.19.35 源码，端口类字段**没有默认值**，不写就不监听。第二，端口是否接受其他设备的连接由 `allow-lan` 决定，默认 `false`；需要开放时先读[全局配置](/config/general/)里的局域网一节。

## 字段速查

| 字段 | 接受的协议 | 平台限制 | 流量范围 | 源码默认值 |
| --- | --- | --- | --- | --- |
| `port` | HTTP(S) 代理 | 文档未列限制 | 由程序主动发来的请求 | 无 |
| `socks-port` | SOCKS4 / 4a / 5 | 文档未列限制 | 同上 | 无 |
| `mixed-port` | HTTP(S) 与 SOCKS 共用一个端口 | 文档未列限制 | 同上 | 无 |
| `redir-port` | redirect 透明代理 | 仅 Linux（含 Android）与 macOS | 仅 TCP | 无 |
| `tproxy-port` | tproxy 透明代理 | 仅 Linux（含 Android） | TCP 与 UDP | 无 |

`authentication` 设置的用户验证作用于 http、socks、mixed 三种入站。

## 最小示例

```yaml
mixed-port: 7890
allow-lan: false
mode: rule
external-controller: 127.0.0.1:9090
secret: "<改成你自己的随机字符串>"
rules:
  - MATCH,DIRECT
```

`mixed-port` 同时接受 HTTP 与 SOCKS 两种代理请求，大多数场景只开这一个端口就够了。`7890` 只是示例里常用的数字，可以换成任何未被占用的端口。`allow-lan: false` 表示不让其他设备接入。

## 哪种入站适合什么用法

| 你的用法 | 建议的入站 | 说明 |
| --- | --- | --- |
| 本机的浏览器或支持代理设置的程序 | `mixed-port` | 一个端口兼容两种协议，最省事 |
| 想把 HTTP 与 SOCKS 分到不同端口 | `port` 加 `socks-port` | 效果与 mixed 相同，只是分开 |
| 需要多个端口，各自走不同规则或固定出口 | `listeners` | 每个入站可单独设置 `rule`、`proxy` |
| 程序不理会代理设置，或想接管整机流量 | [TUN](/config/tun/) | 需要较高权限并改动系统路由，先读专页 |
| 在 Linux 网关上做透明代理 | `redir-port` 或 `tproxy-port` | 还要另行配置系统的转发规则，本站不展开 |
| 给局域网里的其他设备用 | 上述端口加收紧后的 `allow-lan` | 必须同时限定来源并设置用户验证 |

## 程序怎样用上本机端口

端口只是被动等待连接，写了 `mixed-port` 并不会让任何程序自动改道。流量要到达这个端口，通常有两条路：在程序自己的代理设置里填 `127.0.0.1` 和端口号；或者修改操作系统的代理设置，让愿意遵守系统代理的程序跟着走。图形客户端一般提供“系统代理”一类的开关替你完成后者，具体名称以客户端为准。

不读取代理设置的程序不会经过代理端口，这正是它与 TUN 的区别：TUN 在网络层接管流量，不依赖程序配合，代价是更高的权限和更大的影响范围。

## listeners 简介

`listeners` 是更细的入站定义方式，可以同时创建多个类型、地址、端口各不相同的入站。按上游文档，通用字段有 `name`、`type`、`listen`、`port`、`rule`、`proxy`：`name` 可被入站类规则匹配，`rule` 指定一组子规则，`proxy` 把该入站的流量直接交给某个出站或代理组。

```yaml
# 片段：字段与类型是否可用，以你所用版本为准
listeners:
  - name: local-socks
    type: socks
    listen: 127.0.0.1
    port: 7891
```

> **安全提示**：上游文档的示例注明 `listen` 默认监听 `0.0.0.0`，即所有网络接口。使用 `listeners` 时务必显式写 `listen: 127.0.0.1`。文档同时警告：未启用 TLS 的 HTTP、SOCKS、Mixed 入站不应直接暴露到公网。

`listeners` 这个顶层字段在 v1.19.35 源码中存在；但文档针对 Alpha 分支，文档里列出的各种类型与专有字段是否都适用于稳定版，本站没有逐一确认。

## 动手步骤

1. 选一个端口，确认它没有被其他程序占用，方法见[端口冲突排查](/troubleshooting/port-conflict/)。
2. **图形客户端用户**：端口一般在客户端设置里修改，客户端可能在启动内核时覆盖配置文件里的值，以客户端显示的端口为准。
3. **独立内核用户**：在配置文件顶层写入 `mixed-port` 与 `allow-lan: false`，然后重新加载。
4. 找一个支持代理设置的程序，把代理地址设为 `127.0.0.1`、端口设为上面的数字。

## 预期结果

按上游文档与源码，写入 `mixed-port` 后内核应当在该端口同时接受 HTTP 与 SOCKS 请求；`GET /configs` 返回的运行配置中应当能看到 `port`、`socks-port`、`mixed-port` 的当前值；指向该端口的程序发起连接时，日志或连接列表里应当出现对应条目。以上为按文档的描述，本站未运行验证。

## 常见错误

- **以为不写也会监听 7890**：端口没有默认值，不写就没有入口。
- **启动时报端口被占用**：换一个端口，或找出占用者，见[端口冲突排查](/troubleshooting/port-conflict/)。
- **在 Windows 上写 `redir-port` 或 `tproxy-port`**：这两个字段有平台限制，Windows 不在其中。
- **程序没走代理**：先确认程序的代理设置确实指向了这个端口，再考虑规则问题。
- **`listeners` 没写 `listen`**：按文档默认监听所有接口，等于对外开放。

## 恢复与回退

删除端口字段并重新加载，对应的监听按源码应当随之关闭。注意顺序：如果系统代理或某个程序仍指向这个端口，关掉端口后它们会连不上网，所以要先关闭系统代理、清掉程序里的代理设置，再停用端口。整份配置的还原见[更新与备份](/course/update-backup/)。
