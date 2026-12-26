---
title: "Clash Party（旧称 Mihomo Party）：名称、内核与安装包"
h1: "Clash Party：旧称 Mihomo Party 的桌面客户端"
description: "Clash Party 就是过去的 Mihomo Party。本页说明现名与旧称的关系、它内置的 Smart 内核与 Mihomo 内核有什么区别、v2.0.6 安装包按系统怎么分组、怎样核对内置内核版本，并给出与 Clash Verge Rev 的取舍对照表。"
section: clients
keyword: "Mihomo Party / Clash Party"
priority: P0
duration: 15
prereqs: ["/course/what-is-mihomo/", "/clients/"]
goals:
  - "分清 Clash Party 与 Mihomo Party 是同一个项目的现名与旧称"
  - "知道 Smart 内核不是上游 Mihomo，本站课程只适用于 Mihomo 内核"
  - "按发行说明的系统分组选对 v2.0.6 安装包，并自己核对内置内核版本"
  - "能从发行说明里读出与权限有关的变更，并判断它对自己的影响"
applies: "Clash Party v2.0.6"
verify: source
sources: ["clash-party", "wiki-home", "wiki-client", "mihomo-repo"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/clients/clash-verge-rev/", "/clients/compatibility/", "/config/override/", "/config/tun/", "/course/update-backup/"]
quiz:
  - q: "发行页上 clash-party-* 和 mihomo-party-* 两套文件该下哪一套？"
    a: "任选一套即可。v2.0.6 同时用现名和旧称两套文件名发布，对应文件的大小逐一相同；想确认是否逐字节一致，可以比对发行页里各自的 .sha256 文件。"
  - q: "启用 Smart 内核后，本站配置手册里的默认值还适用吗？"
    a: "不一定。Smart 内核不是 MetaCubeX 发布的 Mihomo，本站没有核验它的来源、版本与行为。站内的默认值与行为描述只针对 Mihomo 内核 v1.19.35。"
  - q: "v2.0.6 内置的 Mihomo 内核是哪个版本？"
    a: "发行说明没有写。需要在应用内显示的内核版本或内核启动日志里自己核对，不能根据客户端版本号去猜。"
client: clash-party
---

Clash Party 就是过去的 Mihomo Party：同一个仓库，换了名字。本页把 Mihomo Party / Clash Party 的名称关系、它内置的两种内核、v2.0.6 安装包的分组，以及和 Clash Verge Rev 的取舍讲清楚。编辑组没有安装过它，所以不描述界面，只写能在仓库与发行页核对的事实。

## 先弄清名称

- 现名 **Clash Party**，旧称 **Mihomo Party**。仓库是 `mihomo-party-org/clash-party`——仓库名已改，组织名仍保留旧称。
- v2.0.6 发行页同时提供 `clash-party-*` 与 `mihomo-party-*` 两套文件名，对应文件的大小逐一相同，下载其中一套即可。是否逐字节一致，可以用发行页里各自的 `.sha256` 文件比对（本站未下载比对）。
- Mihomo 上游在文档首页与内核 README 末尾都写明：与 MetaCubeX 无关的下游项目，名称中不得包含 mihomo 一词。这是改名的背景；项目方关于改名的正式说明，本站没有找到公告，因此只陈述“现名与旧称”这一事实。

搜索时两个名字都会遇到。判断是不是同一个项目，看仓库地址，不看名字。

## 它和 Mihomo 内核的关系

README 自称“Another Mihomo GUI”，列出的特性包括：内置 Smart 内核与 Mihomo（Clash Meta）内核、覆写、通过 WebDAV 备份和恢复配置、集成 Sub-Store、无需服务模式的 TUN。有三点需要读者自己把握：

1. **Smart 内核不是上游 Mihomo。** 它不在 MetaCubeX 的内核发行资产里，本站没有核验它的来源、版本与行为。本站课程和配置手册只针对 Mihomo 内核 v1.19.35；启用 Smart 内核后，站内的默认值与行为描述不一定成立。
2. **内置 Mihomo 的版本没有写在发行说明里。** v2.0.6 的发行说明没有内核版本这一项，需要你自己核对，方法见“动手步骤”。
3. **它不在上游文档的三方客户端清单里。** 这只是一个事实，不是好坏评价：上游没有登记它，使用中的问题应反馈给该项目自己。

## 安装包分组

下表按 v2.0.6 发行说明的分组整理，文件名省略了 `clash-party-` 前缀与版本号。

| 发行说明的分组 | 文件名里的系统标记 | 架构 | 包形式 |
| --- | --- | --- | --- |
| Windows 10/11 | `windows` | x64、ia32、arm64 | 安装版 `setup.exe`、便携版 `portable.7z` |
| Windows 7/8 | `win7` | x64、ia32 | 安装版、便携版 |
| macOS 11+ | `macos` | x64（Intel）、arm64（Apple 芯片） | `.pkg` |
| macOS 10.15+ | `catalina` | x64、arm64 | `.pkg` |
| Linux | `linux` | x64 与 arm64（不同包格式写作 amd64、x86_64、aarch64） | `.deb`、`.rpm`、`.pkg.tar.zst`、`.tar.gz` |

每个安装包旁边都有一个同名的 `.sha256` 文件，安装前用它比对下载结果。`win7` 与 `catalina` 是为旧系统单独构建的包，新系统不要选它们。

## 与 Clash Verge Rev 怎么取舍

| 对比项 | Clash Verge Rev v2.6.0 | Clash Party v2.0.6 |
| --- | --- | --- |
| 内置内核 | Mihomo v1.19.35（发行说明写明） | Mihomo 与 Smart 两种，版本未写明 |
| 上游三方客户端清单 | 在，标为维护中 | 不在 |
| 旧系统 | 不支持 Win7；macOS 11+ | 另有 Win7/8 与 macOS 10.15+ 专用包 |
| 32 位 Windows | 没有对应安装包 | 有 ia32 安装包 |
| 改配置的方式（README 自述） | Merge 与 Script 增强 | 覆写 |
| 备份（README 自述） | WebDav 备份与同步 | WebDAV 备份与恢复 |
| 更适合 | 希望内核版本明确、与本站配置手册逐项对照的读者 | 需要旧系统或 32 位支持、能自己核对内核版本的读者 |

两者的覆写机制是各自实现的，不能假定互相通用，迁移时的核对项见[客户端支持矩阵](/clients/compatibility/)。

## 为什么要读发行说明：v2.0.6 的例子

v2.0.6 的发行说明有一个“安全”小节，只有一条：Linux 改用由 systemd 按需启动的辅助服务为 TUN 模式提权，并移除内核的 setuid 权限。

这条变更改的是“内核凭什么拿到管理员权限”：

- **之前**：内核可执行文件带 setuid 位，被启动时就拥有高权限。
- **之后**：内核本身不再带这个权限，需要开 TUN 时由一个系统服务代为完成高权限操作。

对读者的含义是：升级后 TUN 的授权路径变了，系统里多了一个需要知道其存在的服务；不使用 systemd 的发行版是否受影响，发行说明没有写，本站也未核验。类似信息只出现在发行说明里，升级前读一遍，比出问题后再查省事得多。

## 动手步骤

**图形客户端用户**

1. 从事实卡里的发行页按上表选包，比对 `.sha256` 后安装。
2. 启动后先确认当前启用的是 Mihomo 内核还是 Smart 内核。
3. 记下应用内显示的内核版本；看不到时，查内核启动日志里的版本信息。
4. 导入一份你有权使用的配置，先只用系统代理，不开 TUN。
5. 访问一个网站，在连接记录里确认该请求命中的规则与出口。

**独立内核用户**：本页不适用，请看[命令行运行内核](/course/cli/)。

## 预期结果

按项目 README，应当能在两种内核之间选择；按上游文档，使用 Mihomo 内核且处于规则模式时，每条连接都应当能查到命中的规则与出口。如果记下的内核版本不是 v1.19.35，阅读本站配置手册时要留意“以你所用版本为准”的字段。

## 常见错误

| 现象 | 可能原因 | 处理 |
| --- | --- | --- |
| 找不到名为 Mihomo Party 的最新版 | 项目已改名 | 到 `mihomo-party-org/clash-party` 的发行页查看 |
| 在新系统上装了 `win7` 或 `catalina` 包 | 误选了旧系统专用包 | 卸载后换成 `windows` 或 `macos` 包 |
| 配置行为与本站手册不一致 | 启用了 Smart 内核，或内置 Mihomo 版本不同 | 切回 Mihomo 内核并核对版本 |
| Linux 升级到 v2.0.6 后 TUN 的授权方式与以前不同 | 发行说明写明提权改为 systemd 辅助服务 | 按项目文档完成授权；先确认系统使用 systemd |

## 恢复与回退

- **停止接管**：先关 TUN，再关系统代理，最后退出客户端，并到操作系统的网络代理设置里确认已清空。
- **回退版本**：先做一次备份（README 提到 WebDAV 备份与恢复），再安装上一个稳定版。备份里含有配置与凭据，存放位置要可信，见[更新与备份](/course/update-backup/)。
- **卸载**：Windows 与 macOS 用系统的标准卸载方式；Linux 用安装时的包管理器卸载，并确认为 TUN 提权的辅助服务已随之移除。

> **未核验**：辅助服务的单元名称、数据目录位置与卸载残留，本站没有安装验证，请以项目文档为准。
