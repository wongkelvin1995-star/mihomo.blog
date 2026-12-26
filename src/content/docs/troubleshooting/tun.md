---
title: "Mihomo TUN 无法启动：权限、网卡、路由与 DNS 排查"
h1: "Mihomo TUN 无法启动：四类原因逐项排除"
description: "Mihomo TUN 无法启动或开启后断网时，按权限不足、虚拟网卡创建失败、路由问题、DNS 未接管四类逐项排除，说明防火墙与协议栈的关系，并给出关闭 TUN、确认路由表恢复的回滚步骤。"
section: troubleshooting
keyword: "Mihomo TUN 无法启动"
priority: P1
duration: 15
prereqs: ["/config/tun/", "/course/first-run/"]
goals:
  - "能把 TUN 故障归入权限、网卡、路由、DNS 四类之一"
  - "知道开启 TUN 的影响范围以及最小权限的做法"
  - "会按步骤关闭 TUN 并确认系统路由已经恢复"
verify: source
sources: ["wiki-tun", "wiki-service", "wiki-general", "wiki-dns", "mihomo-src-config"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/config/tun/", "/config/dns/", "/config/sniffer/", "/course/service/", "/troubleshooting/dns/", "/troubleshooting/no-network/", "/lab/yaml-check/", "/lab/config-diff/"]
quiz:
  - q: "排查 TUN 问题时，为什么要先回到“系统代理可用”的状态？"
    a: "这样可以确认配置、节点与规则本身没有问题，把范围缩小到 TUN 相关的权限、网卡、路由和 DNS。基线不正常时去调 TUN 字段，只会增加变量。"
  - q: "在 macOS 上自定义了 TUN 网卡名称后无法启动，应先检查什么？"
    a: "检查 device 的取值。上游文档写明 macOS 上只能使用 utun 开头的网卡名。"
  - q: "系统防火墙开启时 system 或 mixed 协议栈无法工作，推荐的做法是什么？"
    a: "在防火墙中单独放行内核程序，或者换用其他协议栈。不建议为此整体关闭防火墙。"
---

Mihomo TUN 无法启动，或者开启后整机断网，是所有故障里影响面最大的一种，因为 TUN 会改动系统的虚拟网卡、路由表和 DNS 去向。本页把原因分成权限、网卡、路由、DNS 四类，告诉你每一类怎样确认，并要求你在动手之前先弄清怎样撤回。字段含义见 [TUN 配置](/config/tun/)，这里只讲现象与处理。

## 先确认现象：先回到基线

> **安全提示**：**影响范围**——开启 TUN 需要更高的系统权限，`auto-route` 会修改系统路由，整台设备的流量都会被引入内核，出错时表现为全部断网。**最小权限做法**——只在确有需要时开启；日常使用系统代理即可满足的，不必开启。**恢复步骤**——见本页末尾“恢复与回退”，动手之前先读一遍。

第一步永远是关闭 TUN，确认系统代理方式能正常使用：

```yaml
tun:
  enable: false   # 源码默认值即为 false
```

基线正常，才说明配置、规则与出口没有问题，接下来看到的异常才能归因于 TUN。基线都不正常时，请先去看[无法联网](/troubleshooting/no-network/)。然后区分两种现象：一是**开不起来**（内核报错、虚拟网卡没有出现），多半是权限或网卡问题；二是**开起来但不通**（网卡在，流量不对），多半是路由或 DNS 问题。

## 分层排查：四类原因对照表

| 现象 | 可能层次 | 怎么确认 | 处理 |
| --- | --- | --- | --- |
| 一开启就报错，日志提到权限、不允许的操作 | 权限不足 | 内核是否以管理员、root 或具备相应 capability 的身份运行 | 通过系统服务或客户端的提权组件运行 |
| 日志提到创建网卡或设备失败 | 虚拟网卡 | 核对 `device` 取值；是否有其他 VPN、虚拟网卡类软件在运行 | 修正网卡名，逐个退出冲突软件后重试 |
| 网卡已出现，但全部不通 | 路由 | 查看路由表，确认出口网卡是否选对 | 多网卡设备手动指定出口网卡 |
| 开启后虚拟机等软件的网络异常 | `strict-route` 的副作用 | 关闭 `strict-route` 后是否恢复 | 权衡后决定是否保留 |
| IP 能通，域名打不开 | DNS 未接管 | `dns.enable`、`dns-hijack` 与平台限制 | 见 [DNS 故障](/troubleshooting/dns/) |
| 只有 `system` 或 `mixed` 协议栈不通 | 防火墙 | 换一个协议栈是否恢复 | 在防火墙中放行内核程序 |

## 各层的处理办法

### 权限不足

创建虚拟网卡和修改路由都是特权操作，内核需要以管理员（Windows）、root 或具备相应 capability（Linux）的身份运行。

- **图形客户端用户**：客户端通常依靠一个系统服务或提权助手来完成这些操作。它没有安装、被系统拦截或在升级后失效，是 TUN 开不起来的常见原因。安装与修复方式以你所用客户端的文档为准，本站不描述具体界面。
- **独立内核用户（Linux）**：上游的 systemd 单元示例通过 `CapabilityBoundingSet` 与 `AmbientCapabilities` 授予 `CAP_NET_ADMIN` 等能力，而不是让你长期开着一个 root 终端。服务的写法见[系统服务](/course/service/)。

不要为了省事把整个客户端长期以管理员身份运行；只让需要特权的那个组件拥有权限。

### 虚拟网卡创建失败

- 上游文档写明，macOS 上 `device` 只能使用 `utun` 开头的网卡名。在其他平台写的自定义名称搬到 macOS 上会失败。不确定时去掉 `device`，让内核自己决定。
- 其他 VPN、虚拟网卡类软件可能占用同名设备，或同样在改写路由。排查时先完全退出它们（包括后台服务），确认 TUN 单独可用，再判断是否能共存。

### 路由问题

- `auto-route` 负责自动设置路由，把流量引入虚拟网卡；源码默认值为 `true`。
- `auto-detect-interface` 自动选择出口网卡。上游文档建议，多个出口网卡同时连接的设备手动指定出口网卡（全局字段 `interface-name`）。有线、无线同时在线或装有虚拟机网卡的机器，尤其要核对这一项。
- `strict-route` 在启用 `auto-route` 时执行更严格的路由规则。文档称它可能使某些应用程序（如 VirtualBox）在某些情况下无法正常工作。遇到虚拟机、容器网络异常时，先关掉它做对照。

查看路由表的命令：

```powershell
# Windows
route print
```

```bash
# Linux；上游文档称 auto-route 默认使用路由表 2022、规则起始索引 9000
ip route
ip rule show
ip route show table 2022
# macOS
netstat -rn
```

### DNS 未接管

IP 能通而域名不通，说明流量进来了但 DNS 查询没有交给内核。依次核对：`dns.enable` 是否为 `true`；`dns-hijack` 是否覆盖了系统发出的查询（源码默认值为 `0.0.0.0:53`）；是否遇到平台限制——文档警告 macOS 与 Windows 无法自动劫持发往局域网的 DNS 请求，Android 开启“私人 DNS”时无法自动劫持。

```yaml
dns:
  enable: true
  nameserver:
    - "<你信任的 DNS 服务器>"
tun:
  enable: true
  auto-route: true
  auto-detect-interface: true
  dns-hijack:
    - any:53
```

> **注意**：启用 `dns.enable: true` 而不写 `nameserver` 时，内核会使用内置的公共 DNS 服务器。上面的片段只用于说明这几个字段之间的关系，不是可直接使用的完整配置。

文档中的 `dns-mode` 等字段针对 Alpha 分支编写，稳定版是否支持请以你所用版本为准。

### 防火墙与协议栈

上游文档说明：打开了防火墙时无法使用 `system` 与 `mixed` 协议栈，需要在防火墙中放行内核程序。正确的做法是**只放行内核这一个程序**，或者改用其他协议栈做对照；本站不建议为此整体关闭系统防火墙或安全软件。

### 逐项开启的顺序

基线可用之后，按下面的顺序一次只开一项，每开一项发起一条新请求验证：

1. `tun.enable: true`，其余保持默认，确认虚拟网卡出现。
2. 确认路由：用 IP 地址直接访问一个你确定可达的目标。
3. 开启 DNS 模块与 `dns-hijack`，用域名访问。
4. 最后再考虑 `strict-route`、自定义 `device` 等可选项。

## 仍未解决时该收集什么

- 操作系统与版本、内核与客户端版本、内核以什么身份运行。
- 完整的 `tun` 与 `dns` 段。
- 开启 TUN 前后各一份路由表输出。
- 第一条错误所在的日志片段，以及同时运行的其他 VPN、虚拟网卡类软件的类型。

> **安全提示**：分享前脱敏。路由表与网卡信息中包含局域网地址、公网地址和设备名，日志中包含节点地址，全部替换为占位符后再贴出。

## 恢复与回退

1. 关闭 TUN：把 `tun.enable` 设为 `false` 并重新加载，或在图形客户端里关闭 TUN 后退出内核。
2. 用上面的命令查看路由表，确认默认路由重新指向物理网卡，指向虚拟网卡的条目已经消失。
3. 仍有残留时，禁用再启用网络适配器，或断开并重新连接网络；还不行就重启系统。
4. 清除 DNS 缓存（Windows 为 `ipconfig /flushdns`），确认系统 DNS 设置已恢复原值。
5. 回到系统代理方式确认基线正常，再决定是否重新尝试 TUN。
