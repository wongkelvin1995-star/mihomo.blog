---
title: "Mihomo TUN 配置：字段、权限与恢复步骤"
h1: "Mihomo TUN 配置：接管范围、字段与回退"
description: "对比 Mihomo TUN 与系统代理的接管范围和风险，按 v1.19.35 源码默认值说明 stack、auto-route、dns-hijack、strict-route 等字段，并给出最小权限做法、单项验证思路和网络异常时恢复到变更前状态的步骤。"
section: config
keyword: "Mihomo TUN 配置"
priority: P0
duration: 25
prereqs: ["/course/first-run/", "/config/dns/"]
goals:
  - "能说清 TUN 与系统代理在接管范围、权限和波及面上的差别"
  - "能读懂 tun 段的主要字段及其默认值"
  - "能按“先基线、再单项”的顺序验证 TUN"
  - "网络异常时能把系统恢复到开启 TUN 之前的状态"
applies: "Mihomo v1.19.35（稳定版）"
verify: source
sources: ["wiki-tun", "wiki-dns", "wiki-service", "mihomo-src-config"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/config/dns/", "/config/dns/fake-ip/", "/config/sniffer/", "/course/service/", "/troubleshooting/tun/", "/troubleshooting/no-network/"]
quiz:
  - q: "v1.19.35 源码里 tun.enable 与 tun.stack 的默认值分别是什么？"
    a: "enable 默认 false，即 TUN 默认关闭；stack 默认 mips。"
  - q: "为什么开启 TUN 通常要同时启用内核 DNS？"
    a: "dns-hijack 会把匹配到的 DNS 请求导入内核的 DNS 模块处理，这个模块需要 dns.enable: true 才工作。"
  - q: "开启 TUN 后整机断网，第一步该做什么？"
    a: "关闭 TUN 或退出内核，然后查看路由表与网卡是否恢复；没有恢复再重启网络或重启系统。不要在断网状态下继续叠加改动。"
  - q: "macOS 上给 TUN 网卡起名有什么限制？"
    a: "按上游文档，device 只能使用以 utun 开头的名称。"
---

Mihomo TUN 配置让内核通过一块虚拟网卡接管系统流量，覆盖面比系统代理大，出问题时波及的范围也更大。本页说明它与系统代理的区别、`tun` 段的主要字段、所需权限，以及验证与恢复的顺序。读完后你能判断自己是否真的需要 TUN，并在网络异常时把系统退回原状。

## 先弄清 TUN 是什么

TUN 是操作系统提供的虚拟网卡。内核创建它之后修改系统路由，让流量先进入这块网卡，再由内核按规则处理。它**默认关闭**：`tun.enable` 在 v1.19.35 源码里是 `false`。

| 对比项 | 系统代理 | TUN |
| --- | --- | --- |
| 接管范围 | 只有读取并遵守系统代理设置的程序 | 经系统路由发出的流量，包括不认系统代理的程序 |
| 是否需要提权 | 监听本机端口，一般不需要 | 需要创建网卡、改路由，必须有管理员或 root 权限，或相应的 capability |
| 对 DNS 的影响 | 程序把域名交给代理，本机 DNS 设置不变 | `dns-hijack` 把 DNS 请求导入内核 DNS 模块 |
| 出问题的波及面 | 关掉系统代理即可，其余网络不受影响 | 路由或 DNS 出错会影响整机联网 |
| 适合 | 浏览器等日常使用 | 确有程序不走系统代理，且你有权管理这台设备 |

> **安全提示**：先用系统代理。只有确认它满足不了需求，并且这是你自己有权管理的设备和网络，再考虑 TUN。

## 字段速查

| 字段 | 默认值（v1.19.35 源码） | 作用与限制 |
| --- | --- | --- |
| `enable` | `false` | 是否启用 TUN |
| `stack` | `mips` | 协议栈，取 `system`、`gvisor`、`mixed`、`mips` |
| `auto-route` | `true` | 自动设置路由，把流量导入 TUN 网卡 |
| `auto-redirect` | `false` | 仅 Linux；自动配置 iptables 或 nftables 重定向 TCP，需要 `auto-route` |
| `auto-detect-interface` | `true` | 自动选择出口网卡；多出口设备，文档建议手动指定 |
| `dns-hijack` | `0.0.0.0:53` | 把匹配的 DNS 请求导入内核 DNS 模块；不写协议即 UDP |
| `strict-route` | `false` | 启用 `auto-route` 时执行更严格的路由，行为因平台而异 |
| `device` | 空 | TUN 网卡名；macOS 只能以 `utun` 开头 |
| `mtu` | 未在默认配置里赋值 | 最大传输单元，文档称一般保持默认 |
| `route-address` | 空 | 只路由这些网段而不是默认路由，一般无需配置 |
| `route-exclude-address` | 空 | 从路由里排除这些网段 |
| `include-interface` / `exclude-interface` | 空 | 限制或排除被路由的接口，二者不可同时配置 |

补充说明：

- **关于 `stack`**：`system` 用系统协议栈，`gvisor` 在用户空间实现协议栈，`mixed` 是 TCP 用 `system`、UDP 用 `gvisor`，`mips` 是内核自研协议栈。上游文档称开启系统防火墙时 `system` 与 `mixed` 需要在防火墙里放行内核。不要为此关闭防火墙；拿不准就保留默认值。
- **关于 `strict-route`**：按上游文档，Linux 上它把所有连接路由到 TUN，并让不支持的网络不可达；Windows 上它添加防火墙规则以减少 DNS 泄露，但可能让部分程序（文档举例为虚拟机软件）异常。
- **较新的字段**：`dns-mode`、`congestion-controller` 等出现在上游文档里，v1.19.35 的配置结构体中也有对应键，但它们的行为本站没有核验，以你所用版本为准。

## 平台限制

上游文档对 DNS 劫持有两条警告：

- macOS 与 Windows 上，无法自动劫持发往局域网的 DNS 请求。如果系统 DNS 指向路由器等局域网地址，请求可能绕过内核。
- Android 上开启了“私人 DNS”时，无法自动劫持 DNS 请求。

## 示例配置

```yaml
# 仅用于说明字段含义，不要直接复制运行。
# 开启 TUN 会修改本机路由并接管 DNS，请先读完本页的“权限”与“恢复与回退”。
mixed-port: 7890
allow-lan: false

dns:
  enable: true
  default-nameserver:
    - "<你信任的 DNS 服务器 IP>"
  nameserver:
    - "<你选择并信任的 DoH 地址>"

tun:
  enable: true
  stack: mips
  auto-route: true
  auto-detect-interface: true
  dns-hijack:
    - "any:53"
  strict-route: false
```

TUN 通常要与 `dns.enable: true` 配合，因为被劫持的 DNS 请求由内核 DNS 模块处理。启用内核 DNS 而不写 `nameserver` 时，内核会使用内置的公共 DNS 服务器，所以示例里明确写出了它。带逐行注释的版本见站内模板 [tun-explained.yaml](/templates/files/tun-explained.yaml)。

## 权限：影响范围与最小权限做法

- **影响范围**：新增一块虚拟网卡；改动系统路由表；DNS 请求被导入内核；Linux 上开启 `auto-redirect` 还会写入防火墙规则。受影响的是整台设备。
- **最小权限做法**：
  - 图形客户端一般通过系统服务或提权助手完成这些操作，而不是让整个界面以管理员身份运行。具体方式以客户端文档为准。
  - Linux 上独立运行内核时，优先给服务单元授予所需的 capability，而不是直接用 root 运行。上游的 systemd 示例里列有 `CAP_NET_ADMIN` 等项，见[作为服务运行](/course/service/)。
  - 不要为了让 TUN 工作而关闭杀毒软件、防火墙或系统完整性保护。

## 动手步骤：单项验证

一次只改一处。图形客户端用户与独立内核用户的顺序相同，区别只在开关：前者用客户端提供的 TUN 开关，后者改 `config.yaml` 并重载。

1. **建立基线**：不开 TUN，只用系统代理，确认当前配置能正常工作。记下此时的路由表与 DNS 设置（命令见“恢复与回退”），并[备份配置](/course/update-backup/)。
2. **只开 TUN**：其余配置一律不动，包括规则、DNS 服务器与 `stack`。
3. **确认路由**：再次查看路由表与网卡列表，应当多出一块 TUN 网卡和指向它的路由。
4. **确认 DNS**：用系统自带的查询工具解析一个域名，看是否由内核应答（开了 [fake-ip](/config/dns/fake-ip/) 时会得到 `198.18.x.x` 段的地址）。
5. **发一条测试请求**：用一个不读取系统代理设置的程序访问你有权访问的地址，在客户端或面板的连接列表里确认这条连接出现并命中了预期规则。

任何一步不符合预期，就停下来关闭 TUN，回到基线再查。

## 预期结果

按上游文档与源码，应当：出现一块 TUN 网卡和指向它的路由；DNS 请求由内核应答；不走系统代理的程序的连接也出现在内核的连接列表里。本站没有在任何系统上运行验证，以上是按字段语义的推断。

## 常见错误

| 现象 | 可能原因 | 处理 |
| --- | --- | --- |
| 开启失败，提示权限不足 | 没有管理员或 root 权限，也没有相应 capability | 按“最小权限做法”授予权限，而不是整体提权运行 |
| 开启后所有域名解析失败 | `dns.enable` 没开，或 `nameserver` 在当前网络不可达 | 先关 TUN 恢复联网，再检查 [DNS 配置](/config/dns/) |
| 用 `system` 或 `mixed` 时不通 | 系统防火墙拦截 | 在防火墙里放行内核，或换回默认协议栈 |

更多现象见 [TUN 排错](/troubleshooting/tun/)。

## 恢复与回退

按设计，关闭 TUN 或正常退出内核时，它添加的网卡与路由应当被撤销。本站没有运行验证这一点，所以请按下面的顺序自己确认：

1. **关闭 TUN**：在客户端里关掉 TUN，或把 `tun.enable` 改回 `false` 并重载；不行就退出内核。
2. **查看是否恢复**，与基线对比。以下都是只读命令：

   ```powershell
   # Windows（PowerShell 或命令提示符）
   route print
   ipconfig /all
   ```

   ```bash
   # macOS
   netstat -rn
   ifconfig

   # Linux
   ip route
   ip rule
   ip addr
   ```

   按上游文档，Linux 上 `auto-route` 默认使用编号 `2022` 的路由表和从 `9000` 起的规则，可以在 `ip rule` 的输出里留意它们是否还在。
3. **仍未恢复**：断开并重新连接网络（或停用再启用网卡）；还不行就重启系统。重启后内核若设置了开机自启，先确认它不会再次自动开启 TUN。
4. **清理 DNS 残留**：用过 fake-ip 的，按 [fake-ip 页面](/config/dns/fake-ip/)的办法清空系统 DNS 缓存。恢复联网后，从“建立基线”重新开始。
