---
title: "Mihomo 全局配置字段速查：模式、日志与局域网访问"
h1: "Mihomo 全局配置：字段、默认值与 LAN 安全"
description: "Mihomo 全局配置字段速查：mode、log-level、ipv6、allow-lan、authentication、find-process-mode 等字段的可选值与 v1.19.35 源码默认值，并说明局域网访问的风险、最小权限做法与恢复步骤。"
section: config
keyword: "Mihomo 全局配置"
priority: P0
duration: 20
prereqs: ["/config/yaml/"]
goals:
  - "查到常用全局字段的可选值与源码默认值"
  - "按场景选择合适的日志级别"
  - "需要给局域网设备使用时，用白名单加用户验证收紧访问范围"
  - "知道配置目录、-d、-f 与安全路径的关系"
verify: source
sources: ["wiki-general", "mihomo-src-config", "mihomo-src-path", "mihomo-src-main"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/config/inbounds/", "/config/controller/", "/config/dns/", "/troubleshooting/port-conflict/"]
quiz:
  - q: "只写 allow-lan: true，不写其他字段，谁可以使用你的代理端口？"
    a: "lan-allowed-ips 的源码默认值是 0.0.0.0/0 和 ::/0，也就是任何能连到这台机器的地址都被允许，而且默认没有用户验证。所以要同时收紧 lan-allowed-ips 并设置 authentication。"
  - q: "配置里完全不写 mode 和 log-level，内核会用什么值？"
    a: "按 v1.19.35 源码的默认配置，mode 为 rule，log-level 为 info。"
  - q: "provider 的 path 写到配置目录以外会怎样？"
    a: "按源码与文档，这类路径必须位于配置目录内，或位于 SAFE_PATHS 环境变量列出的目录内，否则不被接受。"
---

Mihomo 全局配置指写在配置文件顶层、决定内核整体行为的那批字段：运行模式、日志级别、是否允许局域网设备接入、进程匹配方式等。这一页给出常用字段的可选值与 v1.19.35 源码默认值，重点讲清开放局域网访问的风险与收紧办法。读完后你应当能判断一份配置里的全局字段哪些可以省略、哪些必须显式写出。

## 先弄清全局配置的边界

配置文件里没有名为“全局”的分节，这些字段直接写在顶层，与 `proxies`、`rules`、`dns`、`tun` 并列。相邻主题各有专页：监听端口见[代理端口](/config/inbounds/)；`external-controller`、`secret` 等控制端点字段见[控制端点](/config/controller/)，本页只提醒一句：它在源码中没有默认值，不写就不开启。

内核从哪里读配置，由配置目录决定。按 v1.19.35 源码，默认目录是用户主目录下的 `.config/mihomo`（Windows 为 `%USERPROFILE%\.config\mihomo`），默认文件名是 `config.yaml`；启动参数 `-d` 指定目录，`-f` 指定文件。集合的 `path`、`external-ui` 等路径必须在配置目录内，或在 `SAFE_PATHS` 环境变量列出的目录内，该变量的分隔符与系统 PATH 相同。图形客户端自己管理这个目录，位置以客户端为准。

## 字段速查

| 字段 | 可选值 | 源码默认值 | 说明 |
| --- | --- | --- | --- |
| `mode` | `rule` / `global` / `direct` | `rule` | 规则匹配、全局代理（在 GLOBAL 组里选出口）、全部直连 |
| `log-level` | `silent` / `error` / `warning` / `info` / `debug` | `info` | 日志详细程度 |
| `ipv6` | `true` / `false` | `true` | 是否允许内核接受 IPv6 流量；与 `dns.ipv6` 是两个字段 |
| `allow-lan` | `true` / `false` | `false` | 是否允许其他设备经代理端口接入 |
| `bind-address` | `"*"` 或单个 IP | `*` | 其他设备只能通过这个地址接入 |
| `lan-allowed-ips` | 网段列表 | `0.0.0.0/0`、`::/0` | 允许接入的来源，仅在 `allow-lan: true` 时生效 |
| `lan-disallowed-ips` | 网段列表 | 空 | 禁止接入的来源，优先级高于白名单 |
| `authentication` | `用户:密码` 列表 | 空 | 作用于 http、socks、mixed 入站 |
| `skip-auth-prefixes` | 网段列表 | 文档未写默认值 | 来自这些网段的连接跳过验证 |
| `find-process-mode` | `always` / `strict` / `off` | `strict` | 进程匹配；`strict` 由内核判断是否开启，文档建议路由器上用 `off` |
| `unified-delay` | `true` / `false` | `false` | 延迟测试时计算 RTT，消除握手带来的差异 |
| `tcp-concurrent` | `true` / `false` | `false` | 对解析出的所有 IP 并发连接，用最先成功的那个 |
| `profile.store-selected` | `true` / `false` | `true` | 保存经 API 所做的代理组选择，下次启动沿用 |
| `profile.store-fake-ip` | `true` / `false` | 默认配置中未赋值 | 保存 fake-ip 映射表 |
| `interface-name` | 网卡名 | 无 | 指定流量的出站接口 |

## 最小示例

```yaml
mixed-port: 7890
allow-lan: false
mode: rule
log-level: info
ipv6: true
find-process-mode: strict
profile:
  store-selected: true
external-controller: 127.0.0.1:9090
secret: "<改成你自己的随机字符串>"
rules:
  - MATCH,DIRECT
```

除了 `mixed-port`、`external-controller`、`secret` 和 `rules`，其余几行写的都是源码默认值，删掉后行为按源码应当不变。显式写出来的好处是读配置的人不必去查默认值。可对照模板 [minimal-local.yaml](/templates/files/minimal-local.yaml)。

## 日志级别怎么选

| 场景 | 建议 | 理由 |
| --- | --- | --- |
| 日常使用 | `info` | 默认值，输出一般运行内容，并包含 warning 与 error |
| 排查规则命中、DNS、连接失败 | 临时改为 `debug` | 尽可能输出全部信息；量大，排查完改回 |
| 设备资源紧张，只关心故障 | `warning` 或 `error` | 只保留异常 |
| 不想要任何输出 | `silent` | 出问题时没有线索，不建议长期使用 |

按上游文档，日志只输出到控制台和控制页面。日志里会出现你访问的目标地址，贴给别人之前要先脱敏。

## 局域网访问：影响范围与最小权限做法

**影响范围**：`allow-lan: true` 之后，其他设备可以把这台机器的代理端口当作代理使用。由于 `lan-allowed-ips` 默认放行全部地址、`authentication` 默认为空，“只开 allow-lan”等于对所有能连到本机的设备开放，在公共网络或有公网地址的机器上尤其危险。

**最小权限做法**：先确认确实需要；再把来源限定为自己的网段，并加上用户验证；本机程序用 `skip-auth-prefixes` 免验证；系统防火墙只对内网放行该端口。

```yaml
# 片段：先把限制写好，确认需要之后才把 allow-lan 改成 true
allow-lan: false
lan-allowed-ips:
  - 192.0.2.0/24          # 文档保留网段，换成你自己局域网的网段
authentication:
  - "<用户名>:<你的密码>"
skip-auth-prefixes:
  - 127.0.0.1/8
  - "::1/128"
```

**恢复步骤**：把 `allow-lan` 改回 `false`（或删除这一行）并重新加载配置，同时撤销防火墙放行规则。

## 动手步骤

1. 备份当前配置。
2. 对照速查表，找出配置里与默认值不同的全局字段，逐个确认是不是你想要的。
3. **图形客户端用户**：模式、日志级别、局域网访问一般在客户端设置里调整，客户端可能在启动内核时覆盖文件里的值，以客户端显示的状态为准。
4. **独立内核用户**：直接编辑配置目录下的 `config.yaml`，或用 `-f` 指定的文件，然后重新加载。

## 预期结果

按上游文档，改动生效后，`GET /configs` 返回的运行配置里应当能看到 `mode`、`log-level`、`allow-lan`、`ipv6` 等字段的当前值；把 `log-level` 调到 `debug` 后日志条目应当明显增多。以上为按文档的描述，本站未运行验证。

## 常见错误

- **`mode: rules`**：多写了字母，不在三个可选值之内。
- **以为 `ipv6: false` 会让 DNS 不返回 AAAA**：那是 `dns.ipv6` 管的，见 [DNS 配置](/config/dns/)。
- **设置了 `authentication` 后本机程序连不上**：本机也要验证，把回环网段写进 `skip-auth-prefixes`。
- **写了 `lan-allowed-ips` 却没效果**：它只在 `allow-lan: true` 时生效；另外黑名单优先于白名单。
- **路径报错**：`path` 或 `external-ui` 指到了配置目录之外，又没有设置 `SAFE_PATHS`。

## 恢复与回退

全局字段都可以通过删除该行回到源码默认值。改动前保留一份备份，出问题时整份还原并重新加载；开放过局域网访问的，还原后再确认一次 `allow-lan` 的当前值确实是 `false`。
