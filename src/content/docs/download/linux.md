---
title: "Mihomo Linux 下载：架构对照、包类型与校验"
h1: "Mihomo Linux 内核下载、校验与安装"
description: "把 uname -m 的输出对应到 Mihomo Linux 资产的架构名，比较 gz、deb、rpm 与 pkg.tar.zst 四种包的取舍，用 sha256sum 校验后安装到 /usr/local/bin，并以普通用户、只监听回环地址的方式完成首次运行。"
section: download
keyword: "Mihomo Linux 下载"
priority: P0
duration: 15
prereqs: ["/download/"]
goals:
  - "能把 uname -m 的输出对应到正确的资产架构名"
  - "知道四种包类型各自适合什么场景，以及安装前怎样查看包内文件"
  - "会校验、安装并以普通用户身份运行内核"
verify: source
sources: ["mihomo-release-stable", "wiki-faq", "wiki-startup", "mihomo-src-main", "mihomo-src-path"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/course/cli/", "/course/service/", "/download/openwrt/", "/troubleshooting/config-error/", "/official-links/"]
quiz:
  - q: "uname -m 输出 aarch64 时应选哪个架构名的资产？"
    a: "arm64。x86_64 对应 amd64，armv7l 对应 armv7，loongarch64 对应 loong64。"
  - q: "哪些 Linux 用户需要带 go123 标签的构建？"
    a: "按上游常见问题，内核版本在 2.6.32 到 3.1 之间的系统应使用带 go123 标签的构建。可以用 uname -r 查看内核版本。"
assets: linux
---

Mihomo Linux 下载的难点不在命令，而在选文件：v1.19.35 稳定版的 Linux 资产覆盖十多种架构和四种包类型。这一页先用一张表把 `uname -m` 的输出对应到资产架构名，再比较四种包的取舍，最后给出校验、安装到 `/usr/local/bin`、以普通用户身份运行的完整步骤。

## 先弄清架构

```bash
uname -m    # CPU 架构
uname -r    # 内核版本
```

| `uname -m` 输出 | 资产里的架构名 | 备注 |
| --- | --- | --- |
| `x86_64` | `amd64` | 另有 `v1`/`v2`/`v3`/`compatible` 变体，见下文 |
| `i386`、`i686` | `386` | |
| `aarch64` | `arm64` | |
| `armv7l` | `armv7` | |
| `armv6l` | `armv6` | |
| `armv5` 开头 | `armv5` | 只有 `.gz` |
| `riscv64` | `riscv64` | |
| `loongarch64` | `loong64` | 分 `abi1`/`abi2` 两种 ABI，按你的发行版说明选择，对应关系本站未核验 |
| `mips`、`mips64` | `mips`、`mipsle`、`mips64`、`mips64le` | `uname` 可能不区分大小端，再看 `lscpu` 的 Byte Order；32 位 MIPS 还分 `hardfloat`/`softfloat` |
| `s390x`、`ppc64le` | 同名 | |

要安装 `.deb` 时，以 `dpkg --print-architecture` 的输出为准，它反映的是系统软件包的架构。

amd64 的 `v1`/`v2`/`v3` 表示 CPU 指令集等级（GOAMD64），数字越大要求越新。上游对无后缀文件与 `compatible` 的说明已被划掉，本站不下结论；拿不准就选 `v1`。

**老内核**：上游常见问题写明，Linux 内核 2.6.32–3.1 的用户应使用带 `go123` 标签的构建。

## 四种包类型怎么取舍

| 类型 | 适合谁 | 安装方式 | 注意 |
| --- | --- | --- | --- |
| `.gz` | 任何发行版；想自己决定文件放在哪 | `gunzip` 后复制 | 架构覆盖最全；不进包管理器，更新与卸载都要手动 |
| `.deb` | Debian、Ubuntu 一系 | `sudo dpkg -i <文件>` | 安装前用 `dpkg -c <文件>` 查看包内文件 |
| `.rpm` | Fedora、RHEL、openSUSE 一系 | `sudo rpm -i <文件>` | 安装前用 `rpm -qlp <文件>` 查看 |
| `.pkg.tar.zst` | Arch 一系 | `sudo pacman -U <文件>` | 只提供 amd64、arm64、armv7；用 `pacman -Qlp <文件>` 查看 |

> **未核验**：本站没有下载或解开任何发行包，不清楚 `.deb`、`.rpm`、`.pkg.tar.zst` 会把文件装到哪里、是否附带服务单元。请先用上表的查看命令确认，再决定是否安装。下面的步骤以 `.gz` 为主线。

## 动手步骤

**图形客户端用户**：桌面发行版上可以直接用[图形客户端](/clients/)，不需要单独安装内核。

**独立内核用户**：以 amd64 为例，其他架构替换文件名。

1. 只从本页上方表格或 [GitHub 发行页](https://github.com/MetaCubeX/mihomo/releases/tag/v1.19.35)下载到一个单独的目录（下文以 `~/mihomo-dl` 为例），先校验。摘要针对 `.gz` 文件本身。

```bash
cd ~/mihomo-dl
sha256sum mihomo-linux-amd64-v1-v1.19.35.gz
```

2. 摘要与本页表格、发行页一致后解压，并先在原地确认能运行。

```bash
gunzip mihomo-linux-amd64-v1-v1.19.35.gz
chmod +x mihomo-linux-amd64-v1-v1.19.35
./mihomo-linux-amd64-v1-v1.19.35 -v
```

3. 安装到 `/usr/local/bin`。这是全程唯一需要 `sudo` 的一步，作用只是把文件复制进系统目录。

```bash
sudo install -m 755 mihomo-linux-amd64-v1-v1.19.35 /usr/local/bin/mihomo
```

4. 回到普通用户身份，准备配置并运行。默认配置目录是 `~/.config/mihomo`，默认文件名是 `config.yaml`；起步可以用[最小模板](/templates/files/minimal-local.yaml)，它保持 `allow-lan: false`，控制端点只绑定 `127.0.0.1`。

```bash
mkdir -p ~/.config/mihomo
mihomo -t -d ~/.config/mihomo
mihomo -d ~/.config/mihomo
```

> **安全提示**：不开 TUN、不做透明代理时，内核不需要 root。不要用 `sudo mihomo` 运行：那样配置目录会跟着运行身份变化，生成的文件也会归 root 所有。需要常驻运行时，请看 [systemd 服务一课](/course/service/)。

按源码，`~/.config/mihomo` 不存在而环境里设置了 `XDG_CONFIG_HOME` 时，内核会改用 `$XDG_CONFIG_HOME/mihomo`。始终写明 `-d` 可以避免弄错目录。

## 预期结果

以下按 v1.19.35 源码整理，并非本机运行输出：

- `-v` 应当输出以 `Mihomo Meta v1.19.35 linux amd64 with go` 开头的一行。
- `-t` 在配置可解析时应当打印 `configuration file … test is successful`；失败时打印 `test failed`，退出码为 1。
- 前台运行时终端持续输出日志，按 `Ctrl+C` 后进程退出。

参数的完整含义见[命令行一课](/course/cli/)。

## 常见错误

| 现象 | 可能原因 | 处理 |
| --- | --- | --- |
| `Exec format error` | 架构选错 | 对照上面的架构表重新选择 |
| `Permission denied` | 没有执行权限 | `chmod +x <文件>` |
| 启动即退出，提示处理器不满足所需等级 | amd64 等级选高了（按 Go 运行时的行为整理，未复现） | 换成 `v1` |
| 很旧的系统上无法启动 | 内核版本低于新版 Go 的要求 | 用 `uname -r` 确认后换 `go123` 构建 |
| 摘要不一致 | 文件损坏或来源不是上游 | 删除，重新从发行页下载 |
| `-t` 报错 | 配置问题 | 见[配置报错排查](/troubleshooting/config-error/) |

## 卸载与回退

1. 在运行窗口按 `Ctrl+C` 结束进程。
2. 删除二进制：`sudo rm /usr/local/bin/mihomo`。用包管理器安装的，改用对应的卸载命令，包名以查询结果为准。
3. 备份需要保留的 `config.yaml` 后，删除 `~/.config/mihomo`。
4. 如果在 shell 配置或桌面设置里指向过本机代理端口，一并取消，否则内核停止后相关程序会连不上网络。
