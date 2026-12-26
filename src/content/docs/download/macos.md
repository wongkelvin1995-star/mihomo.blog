---
title: "Mihomo Mac 下载：Intel 与 Apple Silicon 内核选择"
h1: "Mihomo macOS 内核下载、校验与系统拦截处理"
description: "用 uname -m 判断 Mac 是 Intel 还是 Apple Silicon，选出对应的 Mihomo darwin 内核，用 shasum 核对 SHA-256，完成 gunzip、chmod 与首次运行；系统拦截未知开发者程序时不关闭 Gatekeeper 的处理思路。"
section: download
keyword: "Mihomo Mac 下载"
priority: P0
duration: 12
prereqs: ["/download/"]
goals:
  - "能判断自己的 Mac 该用 arm64 还是 amd64 资产"
  - "会用 shasum 校验 .gz，并完成解压与赋予执行权限"
  - "知道系统拦截时该核对什么，而不是关闭系统防护"
verify: source
sources: ["mihomo-release-stable", "wiki-faq", "go-amd64", "mihomo-src-main", "mihomo-src-path", "verge-rev", "clash-party"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/clients/", "/clients/clash-verge-rev/", "/clients/clash-party/", "/course/cli/", "/official-links/"]
quiz:
  - q: "uname -m 输出 arm64 时应该下载哪一类资产？"
    a: "文件名含 darwin-arm64 的 .gz。输出 x86_64 时选 darwin-amd64。"
  - q: "系统提示无法验证开发者时，第一件事是什么？"
    a: "回头确认文件来自上游 GitHub 发行页，并且 SHA-256 与发行页一致。不要为此关闭 Gatekeeper。"
assets: darwin
---

Mihomo Mac 下载要先回答一个问题：你的 Mac 是 Intel 还是 Apple Silicon。v1.19.35 稳定版为 macOS 提供了 18 个 `.gz`，两种芯片的文件不能混用。读完这一页，你能选出正确的内核、用 `shasum` 核对 SHA-256、完成解压与首次运行，并知道系统拦截未知开发者程序时应该怎样稳妥处理。

## 先弄清：.gz 里是什么

每个 `.gz` 是一个经 gzip 压缩的命令行可执行文件，不是 `.dmg`，也不是能拖进“应用程序”的 App。上游内核发行页没有图形界面安装包。只想日常使用的话，看[图形客户端](/clients/)更合适：Clash Verge Rev 的 README 写明支持 macOS 11 及以上，Clash Party v2.0.6 的发行说明分别提供 macOS 11+ 与 macOS 10.15+ 的安装包。

## 判断芯片类型

```bash
uname -m
sysctl -n machdep.cpu.brand_string
```

第一条输出 `arm64` 表示 Apple Silicon，输出 `x86_64` 表示 Intel。如果终端本身在转译环境下运行，第一条可能给出 `x86_64`，所以再用第二条看处理器名称做交叉确认。

## 选哪个文件

文件名格式是 `mihomo-darwin-<架构>[-<变体>]-v1.19.35.gz`。`v1`/`v2`/`v3` 只出现在 amd64 资产里，表示 CPU 指令集等级；`go120`、`go122`、`go124` 表示用对应版本的 Go 编译，用来兼容较旧的系统。

| 你的 Mac | 建议的文件 | 说明 |
| --- | --- | --- |
| Apple Silicon | `mihomo-darwin-arm64-v1.19.35.gz` | 不带 go 标签的优先 |
| Intel，不清楚指令集等级 | `mihomo-darwin-amd64-v1-v1.19.35.gz`，或 `amd64-compatible` | 上游对无后缀与 `compatible` 的说明已被划掉，本站不下结论 |
| Intel，已对照 [Go Wiki](https://go.dev/wiki/MinimumRequirements#amd64) 确认满足 v2 或 v3 | 文件名带 `-v2-` 或 `-v3-` 的 `.gz` | 等级选高了无法启动，退回 v1 |
| 不带 go 标签的构建在旧系统上起不来 | 同架构带 `go124`、`go122`、`go120` 的文件 | 兜底选项，见下方说明 |
| 只想日常使用 | 不下载内核 | 改用图形客户端 |

关于 go 标签：上游常见问题里曾有一段“按 macOS 版本挑 go 标签”的说明，现在已被划掉；现行说法是官方构建的所有版本均支持 macOS 10.13 及以上。因此一般直接选不带 go 标签的文件，带标签的留作备用。

## 动手步骤

**图形客户端用户**：跳过本节，客户端自带内核。

**独立内核用户**：以下命令在普通用户的终端里执行，不需要 `sudo`。以 Apple Silicon 为例，Intel 机型把文件名换成你选的那个。

1. 只从本页上方表格或 [GitHub 发行页](https://github.com/MetaCubeX/mihomo/releases/tag/v1.19.35)下载，放进一个单独的目录（下文以 `~/mihomo` 为例）。
2. 先校验再解压。摘要是针对 `.gz` 文件本身的。

```bash
cd ~/mihomo
shasum -a 256 mihomo-darwin-arm64-v1.19.35.gz
```

3. 输出的 64 位十六进制串与本页表格、发行页一致后，解压并赋予执行权限。

```bash
gunzip mihomo-darwin-arm64-v1.19.35.gz
mv mihomo-darwin-arm64-v1.19.35 mihomo
chmod +x mihomo
./mihomo -v
```

4. 准备配置目录 `~/.config/mihomo`，放入 `config.yaml`（可以先用只监听本机的[最小模板](/templates/files/minimal-local.yaml)），检查后前台运行，按 `Ctrl+C` 退出。

```bash
mkdir -p ~/.config/mihomo
./mihomo -t -d ~/.config/mihomo
./mihomo -d ~/.config/mihomo
```

## 系统提示无法验证开发者时

从浏览器下载的命令行程序，首次运行时可能被系统拦下。处理原则：

- **不要关闭 Gatekeeper**，也不要用命令对整个系统放行未知来源的程序。
- 先确认两件事：文件来自上游 GitHub 发行页；SHA-256 与发行页一致。任何一项对不上，就删除文件。
- 是否对这一个文件单独放行，请以系统给出的提示和上游说明为准，自行判断。

> **未核验**：本站没有下载或运行过 macOS 版的内核文件，没有核验上游 darwin 构建的代码签名与公证状态，因此不对“系统一定会拦截”或“一定不会拦截”作出表述。不想处理这类提示的读者，建议改用图形客户端。

## 预期结果

以下按 v1.19.35 源码整理，并非本机运行输出：

- `./mihomo -v` 应当输出以 `Mihomo Meta v1.19.35 darwin arm64 with go` 开头的一行（Intel 机型为 `amd64`）。
- `-t` 在配置可解析时应当打印 `configuration file … test is successful`，失败时打印 `test failed` 并以退出码 1 结束。
- 前台运行后终端持续输出日志，`Ctrl+C` 发出中断信号，进程随之退出。

## 常见错误

| 现象 | 可能原因 | 处理 |
| --- | --- | --- |
| `permission denied` | 没有执行权限 | 执行 `chmod +x mihomo` |
| 提示可执行文件的 CPU 类型不对 | 在 Intel 机器上用了 arm64 文件，或反过来 | 重新用 `uname -m` 确认后换文件 |
| `gunzip` 报告不是 gzip 格式 | 下载不完整，或保存下来的其实是网页 | 删除后重新下载并校验 |
| 摘要与发行页不一致 | 文件损坏或来源不是上游 | 不要运行，重新从发行页获取 |
| `-t` 报错 | 配置本身的问题 | 见[配置报错排查](/troubleshooting/config-error/) |

## 卸载与回退

本页没有安装系统服务，也没有写入系统目录。回退时先在运行窗口按 `Ctrl+C`，备份需要保留的 `config.yaml`，再删除存放 `mihomo` 的目录与 `~/.config/mihomo`。如果你手动在网络设置里把系统代理指向过本机端口，记得一并关闭，否则内核停止后应用会连不上网络。
