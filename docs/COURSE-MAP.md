# 课程地图

> 本文件由 `scripts/gen-docs.mjs` 根据实际页面生成（2026-12-26），请勿手改；课程顺序在 `src/data/site.ts` 的 `COURSE` 中维护。

- 主线 36 课，分 5 级；选修 1 课。
- “时间”是编辑估算的阅读时间（分钟），不含动手练习，也不是统计数据。
- 每课页面由布局统一渲染：学习目标、先修、适用版本与核验程度、正文、知识检查、来源、上一课 / 下一课。
- 正文骨架（概念 → 最小示例或字段速查 → 原创的表格或错误样本 → 动手步骤 → 预期结果 → 常见错误 → 恢复与回退）见 `docs/CONTENT-GUIDE.md`。
- 核验程度：source＝对照上游文档与源码；concept＝概念说明。**没有任何一课做过启动运行或联网测试**；实际执行过的只有 `-v` 与三份演示模板的 `-t`（见 `docs/CONFIG-VERIFICATION.md`）。

## L1 概念入门

分清内核、客户端、面板与配置，知道流量是怎么被接管和分流的。（3 课，约 33 分钟）

| # | 课 | URL | 时间 | 先修 | 目标数 | 检查题 | 正文汉字 | 核验 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Mihomo 是什么 | `/course/what-is-mihomo/` | 10 | — | 4 | 3 | 1706 | concept |
| 2 | 客户端总览 | `/clients/` | 8 | — | — | 见页面 | — | — |
| 3 | 首次运行 | `/course/first-run/` | 15 | Mihomo 是什么、客户端总览 | 4 | 3 | 1476 | source |

## L2 下载与安装

核对发行渠道与架构，装好图形客户端或独立内核，并学会确认版本。（10 课，约 139 分钟）

| # | 课 | URL | 时间 | 先修 | 目标数 | 检查题 | 正文汉字 | 核验 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 4 | 下载中心总览 | `/download/` | 10 | — | — | 见页面 | — | — |
| 5 | Windows 内核 | `/download/windows/` | 12 | 下载中心总览 | 3 | 2 | 1267 | source |
| 6 | macOS 内核 | `/download/macos/` | 12 | 下载中心总览 | 3 | 2 | 1152 | source |
| 7 | Linux 内核 | `/download/linux/` | 15 | 下载中心总览 | 3 | 2 | 1005 | source |
| 8 | Android 选型 | `/download/android/` | 10 | 下载中心总览 | 3 | 2 | 1118 | source |
| 9 | Clash Verge Rev | `/clients/clash-verge-rev/` | 15 | Mihomo 是什么、客户端总览 | 4 | 3 | 1851 | source |
| 10 | Clash Party | `/clients/clash-party/` | 15 | Mihomo 是什么、客户端总览 | 4 | 3 | 1525 | source |
| 11 | CMFA（Android） | `/clients/cmfa/` | 15 | Mihomo 是什么、客户端总览 | 4 | 3 | 1651 | source |
| 12 | 命令行 | `/course/cli/` | 15 | 下载中心总览 | 3 | 3 | 1501 | source |
| 13 | systemd 服务 | `/course/service/` | 20 | 命令行 | 3 | 3 | 1421 | source |

选修：OpenWrt（选修）（`/download/openwrt/`，约 15 分钟）

## L3 YAML 与配置基础

读懂 config.yaml 的结构，写出只监听本机的最小配置。（8 课，约 137 分钟）

| # | 课 | URL | 时间 | 先修 | 目标数 | 检查题 | 正文汉字 | 核验 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 14 | YAML 基础 | `/config/yaml/` | 15 | 首次运行 | 4 | 3 | 1428 | source |
| 15 | 配置字段地图 | `/config/` | 12 | — | — | 见页面 | — | — |
| 16 | 全局配置 | `/config/general/` | 20 | YAML 基础 | 4 | 3 | 1323 | source |
| 17 | 入站端口 | `/config/inbounds/` | 15 | YAML 基础、全局配置 | 3 | 3 | 1413 | source |
| 18 | 出站代理 | `/config/outbounds/` | 20 | YAML 基础、入站端口 | 4 | 3 | 1403 | source |
| 19 | proxy-providers | `/config/proxy-providers/` | 20 | 出站代理 | 4 | 3 | 1408 | source |
| 20 | 代理组 | `/config/proxy-groups/` | 20 | 出站代理、proxy-providers | 4 | 3 | 1438 | source |
| 21 | 导入配置与凭据保护 | `/course/client-config/` | 15 | 首次运行、YAML 基础 | 4 | 3 | 1819 | source |

## L4 规则、DNS 与 TUN

掌握规则顺序、规则集合、解析路径和虚拟网卡，以及每一步怎么回退。（8 课，约 150 分钟）

| # | 课 | URL | 时间 | 先修 | 目标数 | 检查题 | 正文汉字 | 核验 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 22 | 规则 | `/config/rules/` | 20 | YAML 基础、代理组 | 4 | 4 | 1760 | source |
| 23 | rule-providers | `/config/rule-providers/` | 20 | 规则 | 4 | 3 | 1498 | source |
| 24 | GeoIP / GeoSite | `/config/geodata/` | 15 | 规则 | 4 | 3 | 1559 | source |
| 25 | DNS 配置 | `/config/dns/` | 25 | YAML 基础、规则 | 4 | 4 | 1372 | source |
| 26 | fake-ip | `/config/dns/fake-ip/` | 15 | DNS 配置 | 4 | 3 | 1503 | source |
| 27 | nameserver-policy | `/config/dns/policy/` | 15 | DNS 配置 | 4 | 3 | 1532 | source |
| 28 | TUN | `/config/tun/` | 25 | 首次运行、DNS 配置 | 4 | 4 | 1783 | source |
| 29 | 域名嗅探 | `/config/sniffer/` | 15 | 规则、DNS 配置 | 4 | 3 | 1572 | source |

## L5 维护与进阶

让改动经得起订阅更新和内核升级，安全地使用控制端点，并完成结业实验。（7 课，约 112 分钟）

| # | 课 | URL | 时间 | 先修 | 目标数 | 检查题 | 正文汉字 | 核验 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 30 | 覆写 | `/config/override/` | 20 | proxy-providers、rule-providers | 4 | 3 | 1482 | source |
| 31 | 更新、备份与回退 | `/course/update-backup/` | 15 | 命令行 | 3 | 3 | 1533 | source |
| 32 | external-controller | `/config/controller/` | 20 | 全局配置 | 4 | 3 | 1613 | source |
| 33 | Web 控制面板 | `/clients/dashboard/` | 15 | 首次运行、全局配置 | 4 | 3 | 1523 | source |
| 34 | 客户端兼容性对比 | `/clients/compatibility/` | 12 | 客户端总览 | 3 | 3 | 1714 | source |
| 35 | 排错总览 | `/troubleshooting/` | 10 | 首次运行 | 3 | 3 | 1424 | source |
| 36 | 实验室总览 | `/lab/` | 20 | — | — | 见页面 | — | — |

## 两条路线

| 路线 | 可以跳过的课 |
| --- | --- |
| 图形客户端用户 | L2 中的各平台内核页、命令行、systemd |
| 独立内核用户 | L2 中的各客户端页 |

L3 至 L5 对两条路线相同：配置字段对两者都适用，只是修改配置的入口不同。课程不强迫普通用户安装独立内核。

## 结业实验

位于 `/lab/`：本地 YAML 检查 → 用所装版本的内核做配置检查 → 无凭据试运行（最小配置，只有 `MATCH,DIRECT`）→ 观察一条发往自有或授权地址的请求 → 回退。每一步写明“证明了什么 / 没有证明什么”，语法通过不能代替内核检查，内核检查通过不能代替真实连接的验证。

## 不在课程主线内的页面

| 页面 | URL | 说明 |
| --- | --- | --- |
| 关于本站 | `/about/` | 支撑页面 |
| 纠错 | `/contact/` | 支撑页面 |
| 课程路线 | `/course/` | 参考页面 |
| 配置差异对比 | `/lab/config-diff/` | 工具与素材 |
| 规则匹配模拟 | `/lab/rule-match/` | 工具与素材 |
| YAML 语法检查 | `/lab/yaml-check/` | 工具与素材 |
| 上游官方入口 | `/official-links/` | 参考页面 |
| 隐私 | `/privacy/` | 支撑页面 |
| 来源与核验 | `/sources/` | 支撑页面 |
| 机场推荐（推广） | `/subscription/` | 参考页面 |
| 配置模板库 | `/templates/` | 工具与素材 |
| 配置报错 | `/troubleshooting/config-error/` | 排错专题，由排错总览进入 |
| DNS 故障 | `/troubleshooting/dns/` | 排错专题，由排错总览进入 |
| 无法联网 | `/troubleshooting/no-network/` | 排错专题，由排错总览进入 |
| 端口占用 | `/troubleshooting/port-conflict/` | 排错专题，由排错总览进入 |
| 规则不生效 | `/troubleshooting/rule-not-matched/` | 排错专题，由排错总览进入 |
| 订阅更新失败 | `/troubleshooting/subscription-update/` | 排错专题，由排错总览进入 |
| TUN 无法启动 | `/troubleshooting/tun/` | 排错专题，由排错总览进入 |
| 版本记录 | `/versions/` | 参考页面 |
| Clash Meta 旧称与迁移 | `/versions/legacy/` | 参考页面 |
