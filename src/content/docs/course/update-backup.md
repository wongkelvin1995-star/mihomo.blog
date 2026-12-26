---
title: "Mihomo 内核更新与备份：替换、验证与回退流程"
h1: "Mihomo 内核更新、备份与回退"
description: "Mihomo 内核更新前先备份什么、独立内核怎样按“下载、校验、检查旧配置、替换、观察日志”的顺序替换、出问题怎样回退；图形客户端自带内核时如何更新；并以 v1.19.35 的真实条目为例，教你读发行说明判断一次更新是否影响自己。"
section: course
keyword: "Mihomo 内核更新"
priority: P1
duration: 15
prereqs: ["/course/cli/"]
goals:
  - "更新前能列出并备份好需要保留的四样东西"
  - "会按固定顺序替换独立内核，并在出问题时退回旧版本"
  - "能读懂发行说明的分组，判断某一条变更是否与自己有关"
verify: source
sources: ["mihomo-release-stable", "mihomo-release-alpha", "mihomo-releases", "mihomo-src-main", "mihomo-src-path", "verge-rev", "clash-party", "cmfa"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/versions/", "/lab/config-diff/", "/config/override/", "/clients/compatibility/", "/course/service/"]
quiz:
  - q: "替换内核之前，为什么要先用新内核对旧配置执行 -t？"
    a: "新版本可能调整字段或默认行为。先检查可以在不影响当前运行的情况下发现配置不兼容的问题。"
  - q: "图形客户端用户怎样更新内核？"
    a: "通常是更新客户端本身，由它带来新的内核。例如 Clash Verge Rev v2.6.0 的发行说明写明把内核升级到了 Mihomo v1.19.35。"
  - q: "为什么 Alpha 不适合日常环境？"
    a: "它是滚动预发布，只保留最新一次构建，文件名随每次构建变化。出了问题想回到之前的同一个 Alpha 构建，发行页上已经找不到了。"
---

Mihomo 内核更新本身只是替换一个文件，真正需要方法的是前后两步：更新前备份什么，更新后怎样确认没有问题、出了问题怎样退回去。这一课给出独立内核的替换与回退流程，说明图形客户端自带内核时怎样更新，并以 v1.19.35 的真实条目为例教你读发行说明。

## 先弄清：谁在管理你的内核

- **图形客户端用户**：内核是客户端的一部分，随客户端一起更新。不要手动替换客户端目录里的内核文件，除非客户端自己提供了这个功能。
- **独立内核用户**：内核是你自己放进系统的文件，更新、验证与回退都由你负责。

稳定版的节奏可以参考已核验的序列：v1.19.31（2026-09-14）到 v1.19.35（2026-12-12）之间共发布了五个版本，相邻两版间隔在两周到一个月之间。不必追着每一版升级，但也不要长期停留在旧版本。

## 更新前备份什么

| 备份对象 | 位置 | 为什么要备份 |
| --- | --- | --- |
| 配置目录 | 默认是用户主目录下的 `.config/mihomo`，服务方式常用 `/etc/mihomo` | 里面有 `config.yaml`，按源码还有缓存文件 `cache.db` |
| 集合与 GEO 数据文件 | 配置目录内，位置取决于各集合的 `path` | 回退后不必重新下载 |
| 当前的可执行文件 | 例如 `/usr/local/bin/mihomo` | 回退时直接换回 |
| `mihomo -v` 的输出 | 存成文本 | 记录回退目标的确切版本 |

```bash
mkdir -p ~/mihomo-backup
mihomo -v > ~/mihomo-backup/version.txt
cp -a ~/.config/mihomo ~/mihomo-backup/config
cp "$(command -v mihomo)" ~/mihomo-backup/mihomo.old
chmod -R go-rwx ~/mihomo-backup
```

> **安全提示**：备份里含有节点凭据与 `secret`。最后一行把它的权限收紧为仅自己可读；不要把备份上传到公开的网盘或代码仓库。

用客户端的覆写功能维护自定义部分的读者，也要把覆写内容一并备份，见[覆写一页](/config/override/)与[覆写备份示例](/templates/files/override-backup-demo.yaml)。

## 怎样读发行说明

v1.19.35 的发行说明分三组：What's Changed（新功能，4 条）、BUG & Fix（修复，20 条）、Maintenance（维护，7 条）。逐条看标题，问自己“我用到这个功能了吗”：

| 发行说明里的条目 | 谁需要关心 | 更新后验证什么 |
| --- | --- | --- |
| 规则匹配时域名一律转为小写 | 所有写了域名规则的人 | 规则里如有大写字母的域名，确认命中是否与之前一致 |
| 修正默认 `fake-ip-filter` 里 msftncsi 主机名的拼写 | 使用 fake-ip 且依赖默认过滤列表的人 | 自己写了完整 `fake-ip-filter` 的不受影响 |
| 修复 Linux 上 `PROCESS-NAME`、`PROCESS-PATH` 规则在进程退出时漏匹配 | Linux 上用进程规则的人 | 相关规则是否稳定命中 |
| 允许在 fake-ip 模式下关闭 redir-host 映射 | 想使用这项新功能的人 | 字段写法以你所用版本的文档为准 |
| TUN 忽略无效的 `dns-mode` | 在 TUN 配置里写了 `dns-mode` 的人 | 检查该字段的取值是否有效 |
| 某个代理协议的修复 | 只有用到这个协议的人 | 用不到就可以跳过 |

表中前五行都是 v1.19.35 发行说明里的真实条目，右两列是本站的阅读建议。条目的原文见 [v1.19.35 发行页](https://github.com/MetaCubeX/mihomo/releases/tag/v1.19.35)。

## 动手步骤

**图形客户端用户**

1. 备份客户端里的配置与覆写内容，具体的导出方式以客户端自身为准。
2. 阅读客户端新版的发行说明，看它是否写明内置内核的版本。已核验的情况是：Clash Verge Rev v2.6.0 写明内核升级至 Mihomo v1.19.35；Clash Party v2.0.6 与 CMFA v2.11.38 的发行说明没有写内置内核版本。
3. 从客户端自己的 GitHub 发行页更新，然后在客户端里确认显示的内核版本。

**独立内核用户**

1. 完成上面的备份。
2. 下载新版并校验 SHA-256，方法见各平台的[下载页](/download/)。
3. 先不要替换，用新文件检查正在使用的配置：

```bash
./mihomo-new -v
./mihomo-new -t -d ~/.config/mihomo
```

4. 检查通过后停止旧进程，替换文件，再启动。以 systemd 服务为例：

```bash
sudo systemctl stop mihomo
sudo install -m 755 mihomo-new /usr/local/bin/mihomo
sudo systemctl start mihomo
journalctl -u mihomo -e
```

5. 观察日志一段时间，并逐项完成你在上一节列出的验证。想知道新旧两份配置差在哪里，可以用[配置差异对比](/lab/config-diff/)。

> **未核验**：`-t` 检查时是否会联网下载集合或 GEO 数据，本站没有运行验证。内核的控制接口里另有升级类的写入端点，本站不提供操作教程。

## 预期结果

按 v1.19.35 源码，`./mihomo-new -v` 应当输出以 `Mihomo Meta` 加新版本号开头的一行；`-t` 应当打印 `configuration file … test is successful`。替换并启动后，`mihomo -v` 显示的版本应当与你下载的一致，日志里不应出现配置解析错误。本站没有实际执行过升级，以上不是运行记录。

## 常见错误

| 现象 | 可能原因 | 处理 |
| --- | --- | --- |
| 新内核 `-t` 报错，旧内核正常 | 新版本调整了字段或校验 | 暂不替换，对照发行说明与[配置手册](/config/)修改 |
| 替换后版本没有变化 | 系统里有不止一个 `mihomo`，或服务指向别的路径 | 用 `command -v mihomo` 和单元文件里的 `ExecStart` 核对 |
| 提示文件正被占用 | 没有先停止旧进程 | 先停止再替换 |
| 更新后某些域名的走向变了 | 新版本改变了匹配行为 | 回看发行说明，必要时先回退 |
| 更新客户端后配置被重置 | 客户端升级时的行为，本站未核验 | 用更新前的备份恢复 |

## 恢复与回退

```bash
sudo systemctl stop mihomo
sudo install -m 755 ~/mihomo-backup/mihomo.old /usr/local/bin/mihomo
sudo systemctl start mihomo
mihomo -v
```

版本号应当与 `version.txt` 里记录的一致。如果新版本运行期间改写过配置目录里的文件，把备份的配置目录整体恢复回去。图形客户端用户回退时，从客户端的发行页下载上一个版本重新安装，再导入备份；降级安装是否保留数据本站未核验，所以备份必须在升级之前完成。

## Alpha 不要用于日常环境

`Prerelease-Alpha` 是滚动预发布：只保留最新一次构建，文件名里带提交短哈希，每次构建都会变化。这意味着出了问题也很难回到之前用过的同一个 Alpha 构建。它适合用来确认某个修复是否已经合入，不适合放在你每天依赖的设备上。稳定版与 Alpha 的区别见[版本记录](/versions/)。
