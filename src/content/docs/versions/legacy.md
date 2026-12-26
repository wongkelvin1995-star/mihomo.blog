---
title: "Clash Meta 旧内核与 Mihomo 的关系及迁移核对"
h1: "Clash Meta 旧称、旧版内核与迁移核对清单"
description: "Clash Meta 是 Mihomo 的旧称。本页列出当前版本里仍能看到旧名的地方：CLASH_ 开头的环境变量、默认 global-ua、CMFA 的 README 等，并给出把旧教程迁移到 v1.19.35 时要逐项核对的清单。改名的具体日期与公告本站未核验。"
section: versions
keyword: "Clash Meta 旧内核"
priority: P1
duration: 10
prereqs: ["/course/what-is-mihomo/"]
goals:
  - "说清 Clash Meta 与 Mihomo 的关系，知道哪些说法本站没有核验"
  - "认得出当前版本里残留的旧名，不把它们当成另一个软件"
  - "照着旧教程操作前，会逐项核对文件名、目录、字段与内核版本"
verify: source
sources: ["mihomo-repo", "mihomo-src-main", "mihomo-src-config", "mihomo-src-path", "cmfa", "wiki-faq", "wiki-service", "mihomo-releases"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/versions/", "/course/what-is-mihomo/", "/course/update-backup/", "/clients/compatibility/", "/official-links/"]
quiz:
  - q: "为什么 Mihomo 的环境变量还叫 CLASH_HOME_DIR？"
    a: "这是沿用下来的旧名。v1.19.35 源码里命令行参数对应的环境变量仍以 CLASH_ 开头，它们属于 Mihomo，不是另一个软件的设置。"
  - q: "照着一篇写 Clash Meta 的旧教程操作前，至少要核对哪几项？"
    a: "可执行文件名、配置目录、教程用到的字段在当前版本是否仍然存在，以及你的客户端内置的内核版本。"
---

搜索 Clash Meta 旧内核的读者通常有两个疑问：它和 Mihomo 是不是同一个东西，手里那篇旧教程还能不能照做。简短的回答是：Clash Meta 是 Mihomo 的旧称，项目仍由 MetaCubeX 维护；旧教程能否沿用，要逐项核对。这一页列出当前版本里仍然看得到旧名的地方，并给出一份迁移核对清单。

## Clash Meta 与 Mihomo 是什么关系

本站统一写作“Mihomo（旧称 Clash Meta）”。能够确认的是：内核源码仓库现在位于 `MetaCubeX/mihomo`，README 的致谢部分列有 Dreamacro/clash 等项目，发行文件以 `mihomo-` 开头。

> **未核验**：改名发生的具体日期、官方公告的原文，以及旧仓库地址 `MetaCubeX/Clash.Meta` 现在是否跳转、跳到哪里，本站都没有核验，因此不写具体时间，也不对旧地址的行为作出表述。

需要提醒的是，上游文档首页用了玩笑式的代称来指代项目，那不是正式名称，不要据此判断项目归属。

## 仍能看到旧名的地方

下表每一行都对照过 v1.19.35 的源码或对应项目的原文：

| 位置 | 仍然出现的旧名 | 对你的影响 |
| --- | --- | --- |
| 命令行参数的环境变量 | `CLASH_HOME_DIR`、`CLASH_CONFIG_FILE`、`CLASH_OVERRIDE_SECRET` 等，全部以 `CLASH_` 开头 | 写脚本时照这个名字写；`main.go` 里没有 `MIHOMO_` 开头的对应变量 |
| `-v` 的输出 | 按源码，以 `Mihomo Meta` 开头 | 看到 Meta 字样属于正常 |
| 默认 `global-ua` | `clash.meta/<版本号>` | 内核下载外部资源时默认使用的 User-Agent 仍是旧名 |
| CMFA 的 README | 标题为 Clash Meta for Android，正文写 Clash.Meta，并链接到 `MetaCubeX/Clash.Meta` | CMFA 就是 MetaCubeX 的 Android 客户端，不是另一个内核 |
| CMFA 的包名与导入协议 | 包名 `com.github.metacubex.clash.meta`；README 列出 `clash://` 与 `clashmeta://` 两种导入地址 | 旧教程里的这些写法仍对应得上 |
| 上游 systemd 示例 | 单元描述写着 Another Clash Kernel | 只是描述文字，不影响功能 |
| 上游常见问题 | 解释 alpha 与 meta 两个分支的区别 | 文档沿用了旧的分支叫法 |

结论：这些旧名是同一个项目沿用下来的历史痕迹，不代表你装错了软件。

## 旧教程迁移核对清单

| 旧教程里的写法 | 现在应当核对什么 | 在哪里核对 |
| --- | --- | --- |
| 可执行文件名里带 clash 或 meta 字样 | v1.19.35 的发行文件以 `mihomo-` 开头；文件名可以自己改，但脚本和服务里的路径要一致 | [下载中心](/download/) |
| 配置放在别的目录（例如 `.config/clash`） | 当前源码里的默认目录是用户主目录下的 `.config/mihomo`；旧目录是否还被识别，本站未核验 | [命令行一课](/course/cli/) |
| 教程使用了某个配置字段 | 字段是否仍存在、默认值是否变化。默认值以 v1.19.35 源码为准，文档针对 Alpha 分支 | [配置手册](/config/) |
| 教程让你下载某个旧版本号 | 稳定版序列里是否有更新的版本 | [版本记录](/versions/) |
| 教程针对某个图形客户端 | 客户端是否仍在维护、现名是什么、内置的内核版本 | [客户端兼容性](/clients/compatibility/) |
| 教程里的下载地址 | 是否指向上游 GitHub 发行页 | [上游入口核对](/official-links/) |

## 动手步骤

**图形客户端用户**

1. 找到客户端显示的内核版本并记下来。本站没有安装过客户端，显示位置请以客户端自身为准。
2. 对照[版本记录](/versions/)，判断它是当前稳定版、更旧的版本，还是基于 Alpha 的构建。
3. 旧教程给出的整份配置不要直接覆盖现有配置。先备份，再用[配置差异对比](/lab/config-diff/)看清差别。

**独立内核用户**

1. 查看版本，确认正在使用的到底是哪个文件：

```bash
mihomo -v
command -v mihomo
```

2. 把旧配置复制到一个临时目录，用当前内核检查，不要直接在正在使用的目录里试：

```bash
mkdir -p ~/mihomo-migrate
cp <旧配置文件> ~/mihomo-migrate/config.yaml
mihomo -t -d ~/mihomo-migrate
```

3. 检查通过后，再按[更新与备份一课](/course/update-backup/)的流程替换。

## 预期结果

用 v1.19.35 实际执行时，`mihomo -v` 输出以 `Mihomo Meta v1.19.35` 开头的一行；`-t` 通过时打印 `configuration file … test is successful`，否则打印 `test failed` 并以退出码 1 结束。本站没有用任何旧版配置做过检查，旧字段在新版本里的具体报错文字无法提供。

## 常见错误

| 现象 | 可能原因 | 处理 |
| --- | --- | --- |
| 以为 Clash Meta 与 Mihomo 是两个互相竞争的内核 | 旧名仍在多处出现 | 对照上面的“旧名”表 |
| 旧配置在 `-t` 时报错 | 字段已变更或被移除，或 YAML 本身有问题 | 先用 [YAML 检查](/lab/yaml-check/)排除语法问题，再查[配置手册](/config/) |
| 脚本里设置了 `MIHOMO_` 开头的环境变量却不生效 | 源码里的变量名是 `CLASH_` 开头 | 改成正确的名字 |
| 按旧教程下载到了很旧的文件 | 教程的地址过时或不是上游 | 回到上游发行页重新选择 |

## 为什么不建议继续用旧版本

理由只有通用的一条：旧版本拿不到后续的修复。以 v1.19.35 为例，它的发行说明在“BUG & Fix”一组里列了 20 条修复，停留在更早版本就意味着这些问题仍然存在。本站没有核验任何具体的安全漏洞，不对旧版本的安全状况作出判断；是否升级，请阅读发行说明后自行决定。

## 恢复与回退

迁移全程不要动原来的目录：新配置放在临时目录里检查，旧的可执行文件改名保留。发现新版本不适合你时，停掉新进程，把旧文件名改回来，继续使用原来的配置目录即可。临时目录 `~/mihomo-migrate` 确认不再需要后再删除。
