# 关键词与 URL 地图

> 本文件由 `scripts/gen-docs.mjs` 根据实际页面生成（2026-12-26），请勿手改；调整页面后重新运行脚本。

- 已发布页面 58 个：P0 27，P1 26，P2 1，支撑页 4。另有 2 个不索引的功能页（`/search/`、`/404.html`）不在表内。
- 每个 URL 只承担一个主要搜索意图；主词“Mihomo”只由首页承担。
- “主词”是规划时确定的意图标签，**不是经过搜索量验证的结果**：本项目没有取得任何搜索量、难度或排名数据（原因见 `docs/COMPETITOR-RESEARCH.md`）。上线后应以 Bing 网站管理员工具里的真实查询词为准进行调整。
- 站点不输出 meta keywords。

## 已发布

| 优先级 | URL | 主词（意图） | Title | H1 | 实现 |
| --- | --- | --- | --- | --- | --- |
| P0 | `/` | Mihomo | Mihomo 下载与配置教程｜Clash Meta 内核中文指南 | Mihomo 下载、配置与完整使用教程 | .astro |
| P0 | `/clients/` | Mihomo 客户端 | Mihomo 客户端怎么选：按平台对照图形客户端 | Mihomo 客户端：按平台选择图形客户端 | .astro |
| P0 | `/clients/clash-party/` | Mihomo Party / Clash Party | Clash Party（旧称 Mihomo Party）：名称、内核与安装包 | Clash Party：旧称 Mihomo Party 的桌面客户端 | Markdown |
| P0 | `/clients/clash-verge-rev/` | Clash Verge Rev Mihomo | Clash Verge Rev 与 Mihomo：安装包选择和四要素核对 | Clash Verge Rev：内置 Mihomo 内核的桌面客户端 | Markdown |
| P0 | `/clients/cmfa/` | Clash Meta for Android / CMFA | Clash Meta for Android（CMFA）：APK 选择与安全导入 | CMFA：Android 上的 Mihomo 图形客户端 | Markdown |
| P0 | `/config/` | Mihomo 配置 | Mihomo 配置手册：config.yaml 字段地图 | Mihomo 配置：从 config.yaml 到完整字段地图 | .astro |
| P0 | `/config/dns/` | Mihomo DNS 配置 | Mihomo DNS 配置：字段默认值与解析路径 | Mihomo DNS 配置：字段、服务器写法与解析路径 | Markdown |
| P0 | `/config/general/` | Mihomo 全局配置 | Mihomo 全局配置字段速查：模式、日志与局域网访问 | Mihomo 全局配置：字段、默认值与 LAN 安全 | Markdown |
| P0 | `/config/proxy-groups/` | Mihomo 代理组 | Mihomo 代理组怎么配：select、url-test 与 fallback | Mihomo 代理组：类型对比、健康检查与最终出口 | Markdown |
| P0 | `/config/proxy-providers/` | Mihomo proxy-providers | Mihomo proxy-providers 代理集合：字段、格式与凭据安全 | Mihomo proxy-providers：把节点列表放到集合里 | Markdown |
| P0 | `/config/rule-providers/` | Mihomo rule-providers | Mihomo rule-providers 规则集合：类型、行为与引用 | Mihomo rule-providers：规则集合的定义与引用 | Markdown |
| P0 | `/config/rules/` | Mihomo 规则 | Mihomo 规则怎么写：匹配顺序、类型与策略 | Mihomo 规则：顺序、类型与回归用例 | Markdown |
| P0 | `/config/tun/` | Mihomo TUN 配置 | Mihomo TUN 配置：字段、权限与恢复步骤 | Mihomo TUN 配置：接管范围、字段与回退 | Markdown |
| P0 | `/config/yaml/` | Mihomo YAML | Mihomo YAML 语法入门：缩进、引号与常见错误 | Mihomo YAML 语法：结构、引号与错误样本 | Markdown |
| P0 | `/course/` | Mihomo 教程 | Mihomo 教程：五级课程路线与全部课时 | Mihomo 教程：五级课程路线 | .astro |
| P0 | `/course/first-run/` | Mihomo 怎么用 | Mihomo 怎么用：首次运行与结果确认 | Mihomo 首次运行：两条路线与确认方法 | Markdown |
| P0 | `/course/what-is-mihomo/` | Mihomo 是什么 | Mihomo 是什么：内核、客户端、面板与配置的区别 | Mihomo 是什么：先分清四样东西 | Markdown |
| P0 | `/download/` | Mihomo 下载 | Mihomo 下载中心：内核发行包与版本选择 | Mihomo 内核下载中心与发行版本选择 | .astro |
| P0 | `/download/android/` | Mihomo 安卓下载 | Mihomo 安卓下载：内核 .gz 与 CMFA 安装包的区别 | Mihomo 安卓下载：先分清内核文件与 APK | Markdown |
| P0 | `/download/linux/` | Mihomo Linux 下载 | Mihomo Linux 下载：架构对照、包类型与校验 | Mihomo Linux 内核下载、校验与安装 | Markdown |
| P0 | `/download/macos/` | Mihomo Mac 下载 | Mihomo Mac 下载：Intel 与 Apple Silicon 内核选择 | Mihomo macOS 内核下载、校验与系统拦截处理 | Markdown |
| P0 | `/download/windows/` | Mihomo Windows 下载 | Mihomo Windows 下载：内核压缩包怎么选与校验 | Mihomo Windows 内核下载、校验与首次运行 | Markdown |
| P0 | `/lab/` | Mihomo 配置工具 | Mihomo 配置工具：浏览器本地实验室 | Mihomo 配置实验室 | .astro |
| P0 | `/official-links/` | Mihomo 官网 / Mihomo GitHub | Mihomo 官网与 GitHub 入口：怎样识别真正的上游 | Mihomo 官网、GitHub 与文档入口核对 | Markdown |
| P0 | `/templates/` | Mihomo 配置模板 | Mihomo 配置模板：可下载的学习用 YAML 示例 | Mihomo 配置模板库 | .astro |
| P0 | `/troubleshooting/` | Mihomo 常见问题 | Mihomo 常见问题排查：按阶段定位故障 | Mihomo 常见问题：先定位阶段再动手 | Markdown |
| P0 | `/versions/` | Mihomo 最新版本 | Mihomo 最新版本：稳定版、Alpha 与变更记录 | Mihomo 版本记录：稳定版、Alpha 与兼容性 | .astro |
| P1 | `/clients/compatibility/` | Mihomo 客户端对比 | Mihomo 客户端对比：已核验版本与支持矩阵 | Mihomo 客户端支持矩阵与迁移核对清单 | Markdown |
| P1 | `/clients/dashboard/` | Mihomo Web UI | Mihomo Web UI：metacubexd 面板与本地安全设置 | Mihomo Web 面板：连接方式与安全边界 | Markdown |
| P1 | `/config/controller/` | Mihomo external-controller | Mihomo external-controller 控制端点与 secret 安全配置 | Mihomo external-controller：API 监听、鉴权与 CORS | Markdown |
| P1 | `/config/dns/fake-ip/` | Mihomo fake-ip | Mihomo fake-ip 与 redir-host：两种模式怎么选 | Mihomo fake-ip：工作方式、过滤与残留处理 | Markdown |
| P1 | `/config/dns/policy/` | Mihomo nameserver-policy | Mihomo nameserver-policy：按域名指定 DNS 服务器 | Mihomo nameserver-policy 与分流解析 | Markdown |
| P1 | `/config/geodata/` | Mihomo GeoIP / GeoSite | Mihomo GeoIP 与 GeoSite 数据文件：字段与更新 | Mihomo GeoIP / GeoSite：数据文件、字段与更新 | Markdown |
| P1 | `/config/inbounds/` | Mihomo 代理端口 | Mihomo 代理端口怎么配：mixed-port 与入站方式对照 | Mihomo 代理端口与入站：五种端口怎么选 | Markdown |
| P1 | `/config/outbounds/` | Mihomo 代理协议 | Mihomo 代理协议与出站节点：proxies 通用字段 | Mihomo 代理协议：出站节点的通用字段与内置出站 | Markdown |
| P1 | `/config/override/` | Mihomo 覆写 | Mihomo 覆写怎么用：让手改配置不被订阅更新冲掉 | Mihomo 覆写：三个层次与放在哪一层的决策表 | Markdown |
| P1 | `/config/sniffer/` | Mihomo sniffer | Mihomo sniffer 域名嗅探：字段、限制与取舍 | Mihomo sniffer：域名嗅探的字段与边界 | Markdown |
| P1 | `/course/cli/` | Mihomo 命令行 | Mihomo 命令行参数：检查配置、指定目录与重载 | Mihomo 命令行：参数、配置检查与重载 | Markdown |
| P1 | `/course/client-config/` | Mihomo 订阅导入 | Mihomo 订阅导入：在客户端里导入自己的配置 | Mihomo 订阅导入与凭据保护 | Markdown |
| P1 | `/course/service/` | Mihomo systemd | Mihomo systemd 服务：单元文件、权限收紧与回滚 | 用 systemd 运行 Mihomo：单元、权限与回滚 | Markdown |
| P1 | `/course/update-backup/` | Mihomo 内核更新 | Mihomo 内核更新与备份：替换、验证与回退流程 | Mihomo 内核更新、备份与回退 | Markdown |
| P1 | `/download/openwrt/` | Mihomo OpenWrt | Mihomo OpenWrt 选修：架构对应、风险与恢复准备 | 在 OpenWrt 路由器上使用 Mihomo 之前 | Markdown |
| P1 | `/lab/config-diff/` | Mihomo 配置对比 | Mihomo 配置对比：本地逐行差异查看 | Mihomo 配置差异对比 | .astro |
| P1 | `/lab/rule-match/` | Mihomo 规则匹配 | Mihomo 规则匹配模拟：看哪一条先命中 | Mihomo 规则匹配模拟器 | .astro |
| P1 | `/lab/yaml-check/` | Mihomo YAML 校验 | Mihomo YAML 校验：本地语法检查工具 | Mihomo YAML 本地语法检查 | .astro |
| P1 | `/troubleshooting/config-error/` | Mihomo 配置报错 | Mihomo 配置报错怎么排查：语法、字段与路径 | Mihomo 配置报错：三类错误与排查顺序 | Markdown |
| P1 | `/troubleshooting/dns/` | Mihomo DNS 故障 | Mihomo DNS 故障排查：先分清是哪个名字解析失败 | Mihomo DNS 故障：四类名字逐个定位 | Markdown |
| P1 | `/troubleshooting/no-network/` | Mihomo 无法联网 | Mihomo 无法联网怎么办：入口、规则、出口、DNS 四层排查 | Mihomo 无法联网：四层定位法 | Markdown |
| P1 | `/troubleshooting/port-conflict/` | Mihomo 端口占用 | Mihomo 端口占用怎么解决：找出占用者再决定 | Mihomo 端口占用：先识别进程再处理 | Markdown |
| P1 | `/troubleshooting/rule-not-matched/` | Mihomo 规则不生效 | Mihomo 规则不生效的七步核对：顺序、域名与集合 | Mihomo 规则不生效：七步核对清单 | Markdown |
| P1 | `/troubleshooting/subscription-update/` | Mihomo 订阅更新失败 | Mihomo 订阅更新失败：来源、网络、格式、路径、覆写五类排查 | Mihomo 订阅更新失败：五类原因定位 | Markdown |
| P1 | `/troubleshooting/tun/` | Mihomo TUN 无法启动 | Mihomo TUN 无法启动：权限、网卡、路由与 DNS 排查 | Mihomo TUN 无法启动：四类原因逐项排除 | Markdown |
| P1 | `/versions/legacy/` | Clash Meta 旧内核 | Clash Meta 旧内核与 Mihomo 的关系及迁移核对 | Clash Meta 旧称、旧版内核与迁移核对清单 | Markdown |
| P2 | `/subscription/` | Mihomo 机场 | Mihomo 机场推荐：20 家价格、优惠码与退款规则 | Mihomo 机场推荐：20 家套餐与规则对照 | .astro |
| support | `/about/` | 关于本站 | 关于本站：独立的 Mihomo 中文学习指南 | 关于 Mihomo 中文学习指南 | Markdown |
| support | `/contact/` | 纠错 | 纠错与联系：怎样提交更正、不要发送什么 | 纠错与联系方式 | Markdown |
| support | `/privacy/` | 隐私 | 隐私说明：本站收集什么、不收集什么 | 隐私说明与本地数据 | Markdown |
| support | `/sources/` | 来源与核验 | 来源与核验：本站引用的上游资料清单 | 来源与核验记录 | .astro |

## 主词唯一性检查

没有两个页面使用相同的主词。

## 规划中、尚未发布

这些地址目前不生成页面，也不在站点地图里。

| URL | 主词 | 未发布的原因 |
| --- | --- | --- |
| `/config/api/` | Mihomo API | P2：需在受控环境逐个验证只读端点后再发布 |
| `/config/advanced/` | Mihomo 高级配置 | P2：等 IPv6、监听等进阶专题各自成文后再建索引 |
| `/blog/` | Mihomo 技术文章 | 当前会与课程目录重复，已并入 /course/，等有独立专题文章后再启用 |

`/blog/` 及其子路径目前 301 到 `/course/`（见 `public/_redirects`）。

## 词族与承接页面

| 词族 | 示例查询 | 承接页面 |
| --- | --- | --- |
| 品牌 | mihomo、Mihomo 内核、Clash Meta 内核 | `/`、`/course/what-is-mihomo/`、`/versions/legacy/` |
| 官方入口 | Mihomo 官网、Mihomo GitHub | `/official-links/` |
| 下载 | mihomo 下载、Windows / macOS / Linux / Android、amd64、arm64 | `/download/` 及各平台子页 |
| 版本 | mihomo 最新版、更新、回退 | `/versions/`、`/course/update-backup/` |
| 客户端 | Clash Verge Rev、Clash Party（Mihomo Party）、CMFA、Web UI | `/clients/` 及各子页 |
| 教程 | mihomo 教程、怎么用、命令行、systemd、订阅导入 | `/course/` 及各子页 |
| 配置 | config.yaml、YAML、DNS、TUN、规则、代理组、providers、fake-ip、覆写 | `/config/` 及各子页 |
| 工具 | YAML 校验、规则匹配、配置对比、配置模板 | `/lab/` 各页、`/templates/` |
| 问题 | 配置报错、端口占用、规则不生效、TUN 启动失败、DNS 故障、订阅更新失败 | `/troubleshooting/` 及各子页 |
| 延伸 | Mihomo 机场、Mihomo 订阅 | `/subscription/`（含推广链接，不承接核心词） |

## 相邻页面的分工

| 容易重叠的一组 | 分工 |
| --- | --- |
| `/config/dns/` 与 `/troubleshooting/dns/` | 前者讲字段与解析路径，后者讲现象与排查；互相链接，不互相复述 |
| `/config/tun/` 与 `/troubleshooting/tun/` | 前者讲字段、权限与验证顺序，后者讲启动失败的四类原因 |
| `/config/rules/`、`/lab/rule-match/` 与 `/troubleshooting/rule-not-matched/` | 手册讲语法与顺序，工具做离线模拟，排错页讲核对顺序 |
| `/config/yaml/`、`/lab/yaml-check/` 与 `/troubleshooting/config-error/` | 手册讲语法，工具做检查，排错页区分语法、语义与路径三类错误 |
| `/download/` 与 `/official-links/` | 前者承接“下载”，后者承接“官网 / GitHub”这类寻址意图 |
| `/clients/` 与 `/clients/compatibility/` | 前者是选型入口，后者是逐项对比与迁移差异 |
| `/versions/` 与 `/versions/legacy/` | 前者是当前版本数据，后者是旧名称与迁移 |
| `/course/update-backup/` 与 `/config/override/` | 前者讲内核与客户端的升级回退，后者讲配置层面的改动如何不被覆盖 |
