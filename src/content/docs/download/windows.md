---
title: "Mihomo Windows 下载：内核压缩包怎么选与校验"
h1: "Mihomo Windows 内核下载、校验与首次运行"
description: "按 CPU 架构从 31 个 Windows 压缩包里选出合适的 Mihomo 内核：读懂 amd64、386、arm64 与 v1/v2/v3、compatible、go120–go125 变体，用 PowerShell 核对 SHA-256，再完成版本查看、配置检查与前台运行。"
section: download
keyword: "Mihomo Windows 下载"
priority: P0
duration: 12
prereqs: ["/download/"]
goals:
  - "能根据 PowerShell 查到的架构选出对应的 zip"
  - "会用 Get-FileHash 把下载文件与发行页的 SHA-256 对上"
  - "能用 -v、-t 和前台运行确认内核可用，并知道怎样彻底删除"
verify: source
sources: ["mihomo-release-stable", "wiki-faq", "go-amd64", "mihomo-src-main", "mihomo-src-path"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/clients/", "/course/cli/", "/course/first-run/", "/troubleshooting/port-conflict/", "/official-links/"]
quiz:
  - q: "文件名里的 v1、v2、v3 表示什么？"
    a: "只出现在 amd64 资产里，表示 CPU 指令集等级（GOAMD64）。等级越高对 CPU 的要求越新，拿不准时选 v1。"
  - q: "SHA-256 应该对压缩包算，还是对解压出来的 exe 算？"
    a: "对下载到的 zip 本身算。发行页与本站表格记录的摘要都是压缩包文件的摘要。"
faq:
  - q: "Mihomo 有 Windows 安装包吗？"
    a: "上游内核发行页只提供命令行程序的 zip，没有图形界面安装包。想要带界面的软件，请选择内置 Mihomo 内核的图形客户端。"
  - q: "无后缀的 amd64 文件和 compatible 文件对应哪个指令集等级？"
    a: "上游常见问题里关于这两类文件的说明已被划掉，本站不下结论。不确定时选 v1 或 compatible，并以发行页说明为准。"
assets: windows
---

Mihomo Windows 下载最容易卡在第一步：v1.19.35 稳定版给 Windows 准备了 31 个 zip，名字只差几个字符。这一页帮你按 CPU 架构选出合适的内核压缩包，用 PowerShell 核对 SHA-256，并在不改动任何系统设置的前提下完成版本查看、配置检查和一次前台运行。上方表格列出了全部已核验的文件与摘要。

## 先弄清：这里下载的是内核

内核 zip 里只有一个命令行程序，没有窗口、托盘图标或安装向导。如果你只是想日常使用，不需要单独下载内核，直接看[图形客户端](/clients/)，它们自带内核。独立内核适合想学习配置、或要在脚本与无界面环境里运行的人。

## 文件名怎么读

格式是 `mihomo-windows-<架构>[-<变体>]-v1.19.35.zip`。

- **架构**：`amd64` 是 64 位 Intel/AMD 处理器，`386` 是 32 位系统，`arm64` 是 ARM 设备。
- **`v1` / `v2` / `v3`**：只有 amd64 才有，表示 CPU 指令集等级（GOAMD64）。数字越大，要求处理器支持的指令集越新，具体对应见 [Go Wiki](https://go.dev/wiki/MinimumRequirements#amd64)。
- **`go120`–`go125`**：用对应版本的 Go 编译，用来兼容较旧的系统；不带 go 标签的用最新 Go 编译。上游常见问题写明，目前官方构建均支持 Windows 7 及以上，所以多数人用不到 go 标签。
- **无后缀与 `compatible`**：上游常见问题里对这两类文件的说明已被划掉，本站不对它们对应哪个等级下结论。

## 查看本机架构

```powershell
$env:PROCESSOR_ARCHITECTURE
```

输出 `AMD64` 选 amd64，`ARM64` 选 arm64，`x86` 选 386。如果你是在 64 位系统里打开了 32 位的 PowerShell，这里也会显示 `x86`，可以再看 `$env:PROCESSOR_ARCHITEW6432` 是否有值来确认。

## 我该选哪个 zip

| 你的情况 | 建议的文件 | 说明 |
| --- | --- | --- |
| AMD64，不清楚 CPU 的指令集等级 | `mihomo-windows-amd64-v1-v1.19.35.zip`，或 `amd64-compatible` | v1 是 GOAMD64 的最低等级，拿不准就从这里开始 |
| AMD64，已对照 Go Wiki 确认满足 v2 或 v3 | 文件名带 `-v2-` 或 `-v3-` 的 zip | 等级选高了程序无法启动，退回 v1 即可 |
| ARM64 | `mihomo-windows-arm64-v1.19.35.zip` | 该架构只有这一个文件 |
| x86（32 位系统） | `mihomo-windows-386-v1.19.35.zip` | 不带 go 标签的优先 |
| 不带 go 标签的构建在旧系统上无法启动 | 同架构带 `go120`–`go125` 的 zip | 属于兜底选项，先看发行页说明 |
| 只想日常使用，不想碰命令行 | 不下载内核 | 改用[图形客户端](/clients/) |

## 动手步骤

**图形客户端用户**：跳过本节。客户端已经内置内核，版本以客户端自己的发行说明为准。

**独立内核用户**：下面的命令都在普通权限的 PowerShell 里执行，不需要“以管理员身份运行”。

1. 新建一个目录（下文以 `%USERPROFILE%\mihomo` 为例），把选好的 zip 下载进去。下载链接只用本页表格或 [GitHub 发行页](https://github.com/MetaCubeX/mihomo/releases/tag/v1.19.35)。
2. 计算摘要，并与本页表格、发行页上该文件的 SHA-256 对照。`Get-FileHash` 输出大写字母，`-eq` 比较不区分大小写。

```powershell
cd "$env:USERPROFILE\mihomo"
$expected = "<从本页表格复制的 SHA-256>"
(Get-FileHash -Algorithm SHA256 .\mihomo-windows-amd64-v1-v1.19.35.zip).Hash -eq $expected
```

3. 结果为 `True` 再解压。把解压出的 `.exe` 重命名为 `mihomo.exe`（原文件名以实际解压结果为准）。

```powershell
Expand-Archive .\mihomo-windows-amd64-v1-v1.19.35.zip -DestinationPath .
.\mihomo.exe -v
```

4. 准备配置目录。默认目录是 `%USERPROFILE%\.config\mihomo`，默认文件名是 `config.yaml`。没有现成配置时，可以先用只监听本机的[最小模板](/templates/files/minimal-local.yaml)。

```powershell
New-Item -ItemType Directory -Force "$env:USERPROFILE\.config\mihomo"
.\mihomo.exe -t -d "$env:USERPROFILE\.config\mihomo"
```

5. 检查通过后前台运行，按 `Ctrl+C` 退出。

```powershell
.\mihomo.exe -d "$env:USERPROFILE\.config\mihomo"
```

> **未核验**：配置目录里没有 `config.yaml` 时内核会怎样处理，本站没有运行验证，所以请先放好配置再执行。

## 预期结果

2026-12-24，本站在 Windows 10（amd64）上下载了 `mihomo-windows-amd64-v1-v1.19.35.zip`，核对大小与 SHA-256 一致后，执行过下面前两项；第三项没有执行，是按源码整理的行为：

- 解压：压缩包里只有一个文件 `mihomo-windows-amd64-v1.exe`。`-v` 输出 `Mihomo Meta v1.19.35 windows amd64 with go1.26.12 Sat Dec 12 09:36:16 UTC 2026`，下一行是 `Use tags: with_gvisor`。
- `-t`：检查[最小模板](/templates/files/minimal-local.yaml)时打印 `configuration file … test is successful`，退出码为 0；配置有错时打印 `test failed`，退出码为 1。
- 前台运行：窗口应当持续输出日志，收到 `Ctrl+C` 的中断信号后进程退出。

`-t` 通过只说明内核能解析这份配置，不代表其中的节点可用，详见[命令行一课](/course/cli/)。

## 常见错误

| 现象 | 可能原因 | 处理 |
| --- | --- | --- |
| 一启动就退出，提示处理器不满足所需的微架构等级 | amd64 的等级选高了（按 Go 运行时的行为整理，未在本机复现） | 换成 `v1` 的 zip |
| 比较结果是 `False` | 下载不完整，或文件不是来自上游 | 删除后从发行页重新下载，不要运行 |
| 提示找不到命令 `mihomo` | PowerShell 不会直接执行当前目录的程序 | 写成 `.\mihomo.exe` |
| 系统安全组件给出警告 | `amd64-v1` 这一份 exe 没有 Authenticode 代码签名（本站 2026-12-24 用 `Get-AuthenticodeSignature` 检查，其他变体未查） | 不要关闭防护；先确认来源与 SHA-256，再按系统提示自行判断 |
| 弹出防火墙放行询问 | 配置可能在监听非回环地址 | 先检查 `allow-lan` 与监听地址，不要直接点允许 |
| 日志提示端口被占用 | 端口已被其他程序使用 | 见[端口冲突排查](/troubleshooting/port-conflict/) |

## 卸载与回退

本页的步骤没有运行安装程序，也没有注册系统服务，回退只需要三步：

1. 在运行窗口按 `Ctrl+C` 结束进程。
2. 备份需要保留的 `config.yaml`，然后删除存放 `mihomo.exe` 的目录和 `%USERPROFILE%\.config\mihomo`。
3. 如果你曾手动把系统代理指向本机端口，把它关掉，否则浏览器会因为连不上已经停止的内核而无法联网。
