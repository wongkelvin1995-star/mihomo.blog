---
title: "Mihomo systemd 服务：单元文件、权限收紧与回滚"
h1: "用 systemd 运行 Mihomo：单元、权限与回滚"
description: "在 Linux 上把 Mihomo 做成 systemd 服务：先确认前台能跑，再写一份专用用户、不授予额外能力的单元文件，逐项解释 ExecStart、Restart、ExecReload 与上游示例里各项 capability 的用途，并给出启用、看日志与完整回滚的步骤。"
section: course
keyword: "Mihomo systemd"
priority: P1
duration: 20
prereqs: ["/course/cli/"]
goals:
  - "看懂 systemd 单元里与 Mihomo 相关的每一行"
  - "能按“不使用 TUN 与透明代理”的前提收紧服务权限"
  - "会启用、查看状态与日志，并能把系统完整恢复到安装前"
verify: source
sources: ["wiki-service", "mihomo-src-main", "mihomo-src-path", "wiki-tun"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/course/cli/", "/course/update-backup/", "/config/tun/", "/config/controller/", "/troubleshooting/port-conflict/"]
quiz:
  - q: "为什么要先在前台跑通，再做成服务？"
    a: "前台运行时错误直接显示在终端里，容易定位。做成服务后同样的错误会变成不断重启和一堆日志，排查成本更高。"
  - q: "systemctl reload mihomo 实际做了什么？"
    a: "执行单元里的 ExecReload，也就是向主进程发送 HUP 信号。按源码，内核收到后重新解析配置，解析失败只记录错误而不退出。"
  - q: "不使用 TUN 与透明代理时，上游示例里的 capability 需要保留吗？"
    a: "按本课的收紧思路可以全部去掉，改用专用的普通用户运行。这一做法按 systemd 通用机制整理，没有经过实际运行验证。"
---

Mihomo systemd 服务解决的是“关掉终端内核就停了”的问题。这一课只讲 Linux 上的 systemd：先确认前台能跑，再写一份单元文件，弄懂每一行的作用，然后在不使用 TUN 与透明代理的前提下把权限收到最小，最后给出完整的回滚步骤。

> **未核验**：Windows 服务与 macOS 的 launchd 本站没有核验，不提供步骤。这两个系统上需要常驻运行的读者，建议使用[图形客户端](/clients/)。

## 先弄清：服务化改变了什么

做成服务后，内核由 systemd 启动、随系统开机、崩溃后自动拉起，日志进入 journal。代价是：它以谁的身份运行、拥有哪些特权，都由单元文件决定——写得宽，内核就拿到很大的系统权限。上游文档的示例为了兼容 TUN 等功能授予了七项 capability，下面先看懂它们。

## 上游示例里的 capability 是干什么的

各项 capability 的含义来自 Linux 的通用定义；“何时需要”一列是本站结合内核功能所作的整理，未经实际运行验证。

| 上游示例授予的项 | 通用含义 | 不用 TUN 与透明代理时 |
| --- | --- | --- |
| `CAP_NET_ADMIN` | 配置网卡、路由表与防火墙规则 | 可去掉；TUN 的自动路由需要它 |
| `CAP_NET_RAW` | 使用原始套接字 | 可去掉 |
| `CAP_NET_BIND_SERVICE` | 监听 1024 以下的端口 | 端口都在 1024 以上时可去掉 |
| `CAP_SYS_TIME` | 修改系统时间 | 可去掉；上游文档的 NTP 配置里有写入系统时间的选项，不用就不需要 |
| `CAP_SYS_PTRACE` | 查看其他进程的信息 | 可去掉；推测与按进程匹配的规则有关，未核验 |
| `CAP_DAC_READ_SEARCH` | 绕过文件读取与目录搜索的权限检查 | 可去掉；改用正确的目录属主 |
| `CAP_DAC_OVERRIDE` | 绕过文件读、写、执行的权限检查 | 可去掉；同上 |

## 最小示例：一份收紧过的单元文件

下面的单元是本站自行编写的，与上游示例等价的部分只有启动与重载命令。前提：只用 `mixed-port` 一类 1024 以上的本机端口，不开 TUN，不做透明代理。

```ini
# /etc/systemd/system/mihomo.service
[Unit]
Description=Mihomo kernel (loopback only, no TUN)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=mihomo
Group=mihomo
ExecStart=/usr/local/bin/mihomo -d /etc/mihomo
ExecReload=/bin/kill -HUP $MAINPID
Restart=on-failure
RestartSec=5
LimitNOFILE=65536
NoNewPrivileges=true
CapabilityBoundingSet=
AmbientCapabilities=
ProtectSystem=full
ReadWritePaths=/etc/mihomo
ProtectHome=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

> **未实测**：这份单元按 systemd 通用机制整理，没有在任何机器上运行过。请先在可以随时重装的环境里验证。

逐项说明：

- `User` / `Group`：用专用的普通用户运行，不用 root。
- `ExecStart`：启动命令。`-d /etc/mihomo` 指定配置目录，与上游示例使用的目录一致。
- `ExecReload`：`systemctl reload` 时向主进程发送 HUP 信号，内核据此重载配置。
- `Restart=on-failure`：只在异常退出时重启，`RestartSec=5` 让两次重启间隔 5 秒。上游示例用的是 `Restart=always`；配置有误时，间隔可以避免日志被快速刷满。
- `CapabilityBoundingSet=` 与 `AmbientCapabilities=` 留空：不授予任何额外能力。`NoNewPrivileges=true` 禁止进程再获取新特权。
- `ProtectSystem=full` 把 `/usr`、`/etc` 等目录设为只读，`ReadWritePaths` 再单独放开配置目录，因为内核要在里面写缓存与集合文件。`ProtectHome` 与 `PrivateTmp` 隔离主目录与临时目录。

## 动手步骤

**图形客户端用户**：不需要这一课。是否以服务方式运行内核由客户端自己管理，不要再手动创建同名服务。

**独立内核用户**（以下命令需要 `sudo`，影响范围是新增一个系统用户、一个目录和一个单元文件）：

1. 先按[命令行一课](/course/cli/)在前台跑通，确认配置能通过 `-t`。
2. 创建专用用户与配置目录，目录权限 700，配置文件权限 600。`nologin` 的路径因发行版而异。

```bash
sudo useradd --system --no-create-home --shell /usr/sbin/nologin mihomo
sudo install -d -o mihomo -g mihomo -m 700 /etc/mihomo
sudo install -o mihomo -g mihomo -m 600 config.yaml /etc/mihomo/config.yaml
```

3. 用服务身份再检查一次配置，确认权限没有问题。

```bash
sudo -u mihomo /usr/local/bin/mihomo -t -d /etc/mihomo
```

4. 写入上面的单元文件，检查语法后加载、启动。

```bash
sudo systemd-analyze verify /etc/systemd/system/mihomo.service
sudo systemctl daemon-reload
sudo systemctl start mihomo
```

5. 查看状态与日志，确认正常后再设置开机自启。

```bash
systemctl status mihomo
journalctl -u mihomo -e
sudo systemctl enable mihomo
```

以后修改配置，先用第 3 步的命令检查，再执行 `sudo systemctl reload mihomo`。

## 预期结果

按 systemd 的通用行为与上游文档，`systemctl status mihomo` 应当显示 `active (running)`，主进程的用户是 `mihomo`；`journalctl -u mihomo -f` 应当持续输出内核日志。重载时，按源码，内核收到 HUP 后重新解析配置，失败只记录错误而不退出，所以每次重载后都要看日志确认。

## 需要 TUN 或透明代理时

这会把影响范围从“一个本机端口”扩大到“整台机器的路由与 DNS”。

- **影响范围**：内核会修改路由表，配置错误可能导致整机断网；远程服务器还可能连 SSH 都断开。
- **最小权限做法**：只加回确实需要的项，从 `CAP_NET_ADMIN` 开始，同时写进 `CapabilityBoundingSet` 与 `AmbientCapabilities`；仍然使用专用用户。上游示例授予的是完整的七项，具体需要哪几项本站未核验。
- **恢复步骤**：事先保留一条不依赖该机器网络的管理通道；出问题时执行 `sudo systemctl stop mihomo`，再按 [TUN 排查](/troubleshooting/tun/)检查残留的路由。

字段本身的说明见 [TUN 一页](/config/tun/)。

## 常见错误

| 现象 | 可能原因 | 处理 |
| --- | --- | --- |
| 状态在 `activating` 与 `failed` 之间反复 | 配置有误，服务不断重启 | `journalctl -u mihomo -e` 看最后的错误，用第 3 步的命令复现 |
| 日志里出现 `permission denied` | 配置目录或文件的属主不是 `mihomo` | 重新执行第 2 步的 `install` 命令 |
| 无法监听 53 等低位端口 | 没有 `CAP_NET_BIND_SERVICE` | 改用 1024 以上的端口，或只加回这一项 |
| 提示只读文件系统 | 内核要写的路径不在 `ReadWritePaths` 里 | 把路径放到配置目录内 |
| `reload` 之后配置没有变化 | 新配置解析失败 | 看日志，修正后再重载 |

## 恢复与回退

完整回滚，回到安装前的状态：

```bash
sudo systemctl stop mihomo
sudo systemctl disable mihomo
sudo rm /etc/systemd/system/mihomo.service
sudo systemctl daemon-reload
```

之后按需清理：先备份 `/etc/mihomo/config.yaml`，再删除配置目录、二进制与专用用户。

```bash
sudo rm -r /etc/mihomo
sudo rm /usr/local/bin/mihomo
sudo userdel mihomo
```

最后检查是否有程序或环境变量仍指向本机代理端口，一并取消，否则它们会因为连不上已停止的内核而无法联网。
