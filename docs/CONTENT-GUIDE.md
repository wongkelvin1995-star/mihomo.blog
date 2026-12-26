# 内容写作规范

适用于 `src/content/docs/**/*.md`。文件路径即 URL：`config/rules.md` → `/config/rules/`，`config/dns/index.md` → `/config/dns/`。

## 1. 读者与立场

- 读者：想在**自己有权管理的设备和网络**上使用 Mihomo 的中文用户，从新手到会改配置的人。
- 本站是独立学习指南，不是 MetaCubeX 官方，不发布软件，不提供节点或订阅。
- 不对任何网络服务的可用性、速度、解锁能力作出保证；技术正文不写“翻墙”“科学上网”“机场推荐”等内容，也不放推广链接。推广内容只允许出现在首页“机场资料”版块与 `/subscription/`（顶部导航名为“机场推荐”，只是站内入口）；仓库首页的 `README.md` 也有，由 `npm run docs:readme` 生成，数据来自 `data/providers.json`，链接必须带 `rel="sponsored nofollow noopener"` 并在同处说明佣金关系；不出现任何真实订阅地址、token、服务器地址或密钥。
- 清楚区分三层：**内核**（mihomo 可执行文件）、**图形客户端**（Clash Verge Rev、Clash Party、CMFA 等）、**Web 控制面板**（metacubexd 等）。普通用户不需要单独安装内核，不要强迫他们走命令行。

## 2. 事实纪律（最重要）

- 技术事实只能来自 `docs/SOURCE-REGISTER.md` 的“已核验事实摘要”，或你亲自到上游文档源文件里核对过的内容。超出范围的写“未核验”或不写。
- **没有任何内容做过启动运行或联网测试。** 实际执行过的只有 v1.19.35 的 `-v`，以及三份演示模板与两份对照的 `-t`（见 `docs/CONFIG-VERIFICATION.md`）；引用这些输出时写明版本与日期。除此之外不得写“实测”“亲测”“经测试”“保证可用”；“预期结果”一律表述为“按上游文档/源码，应当……”。
- 不描述客户端的具体按钮位置、菜单文字或界面截图（没有装过）。只写各客户端共有的概念与“到哪里核对”。
- 版本只写已核验的：内核稳定版 v1.19.35（2026-12-12）；Clash Verge Rev v2.6.0；Clash Party v2.0.6；CMFA v2.11.38；metacubexd v1.281.1。不要编造其他版本号、日期、下载量、文件大小或哈希。
- 上游文档针对 Alpha 分支。字段默认值以 SOURCE-REGISTER 的源码默认值表为准；文档里的新字段要写“以你所用版本为准”。
- 不编造个人经历、用户评价、统计数字、搜索量。作者身份统一为“编辑组”，正文不写“我”的个人经验故事。

## 3. 安全默认值

所有 YAML 示例必须满足：

- 监听只绑定回环：`allow-lan: false`；控制端点写 `external-controller: 127.0.0.1:9090` 并配 `secret: "<改成你自己的随机字符串>"`。
- 凭据一律占位符：`<你的服务器地址>`、`<你的密码>`、`<你的配置地址>`。域名示例只用 `example.com`、`example.org`、`example.net`、`*.test`，IP 用文档保留段 `192.0.2.0/24`、`198.51.100.0/24`、`203.0.113.0/24`、`2001:db8::/32`。
- 不默认开启 TUN、不默认改系统路由；涉及 TUN、系统服务、管理员权限、LAN 暴露时必须写：**影响范围 → 最小权限做法 → 恢复步骤**。
- 不教关闭杀毒软件、系统完整性保护、证书校验（`skip-cert-verify: true` 只能作为“不建议”的反例出现）。
- 启用 `dns.enable: true` 的示例必须提示：不写 `nameserver` 时内核会使用内置的公共 DNS 服务器。
- 命令示例要写清前提与目标文件，不写会在读者机器上自动提权或联网下载的一键脚本（`curl | sh` 一律不写）。

## 4. Frontmatter

```yaml
---
title: "Mihomo 规则怎么写：顺序、类型与策略引用"   # <title>，8–48 字，全站唯一，不带站名
h1: "Mihomo 规则：顺序、类型与回归用例"             # 页面唯一 H1，6–48 字，与 title 不必相同
description: "……"                                  # 50–150 字，针对本页意图，不堆砌关键词
section: config            # download | clients | course | config | troubleshooting | versions | support
keyword: "Mihomo 规则"     # 本页主要搜索意图，仅内部使用
priority: P0               # P0 | P1 | support
duration: 15               # 预计学习分钟数（编辑估算），课程类页面必填
prereqs: ["/config/yaml/"] # 先修页面的站内路径
goals:                     # 2–4 条学习目标
  - "……"
applies: "Mihomo v1.19.35（稳定版）"   # 可省略，默认即此值；客户端页写客户端版本
verify: source             # source=对照上游文档或源码核验；syntax=示例只做过 YAML 语法验证；concept=纯概念
sources: ["wiki-rules", "mihomo-src-config"]   # data/sources.json 里的 sourceId，至少 1 个
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/config/rule-providers/", "/lab/rule-match/", "/troubleshooting/rule-not-matched/"]
quiz:                      # 2–4 道知识检查题，课程类页面必填
  - q: "……？"
    a: "……"
faq: []                    # 可选，页面底部可见问答
assets: windows            # 可选，仅下载平台页：windows | darwin | linux | android，自动渲染已核验资产表
client: clash-verge-rev    # 可选，仅客户端页：clash-verge-rev | clash-party | cmfa | metacubexd，自动渲染事实卡
---
```

YAML 字符串里有冒号、引号、`#`、`<`、`>` 时一律用双引号包住整个值；值内的双引号用 `\"` 转义。

## 5. 正文结构

布局已经自动渲染：面包屑、H1、适用版本/核验日期/核验程度、学习目标与先修、来源列表、知识检查、上一课/下一课、相关页面。**正文不要重复这些**，不要再写 H1，不要在结尾手写“参考来源”“相关阅读”列表。

正文从一段 80–160 字的导语开始（自然包含本页主词，说明读完能做什么），然后用 `##` 分节。课程与配置类页面按下面的骨架写，标题文字可以按内容调整，但这些要素都要有：

1. `## ……是什么 / 先弄清……` —— 概念与边界
2. `## 最小示例` 或 `## 字段速查` —— 可读的 YAML 或命令，配逐行说明
3. 一个**原创的**决策表、对比表、流程说明或错误样本（每篇至少一个）
4. `## 动手步骤` —— 编号步骤，区分“图形客户端用户”和“独立内核用户”
5. `## 预期结果` —— 按文档/源码应该看到什么，怎样判断成功
6. `## 常见错误` —— 现象、原因、处理
7. `## 恢复与回退` —— 怎样回到修改前的状态

排错类页面的骨架：`## 先确认现象` → `## 分层排查`（表格或编号）→ `## 各层的处理办法` → `## 仍未解决时该收集什么`（提醒脱敏）→ `## 恢复与回退`。

篇幅：以把任务讲清楚为准，通常 1000–1800 个汉字（不含代码）。不要注水，不要一段话换同义词重复。

## 6. Markdown 约定

- 只用标准 Markdown（表格、围栏代码、列表、引用）。不要用 MDX、不要写 `<script>`、不要引入外部图片。
- 代码块标语言：`yaml`、`bash`、`powershell`、`ini`、`text`、`json`。
- 提示框用引用块加粗体前缀：`> **注意**：……`、`> **安全提示**：……`、`> **未核验**：……`。
- 站内链接用根路径并带结尾斜杠：`[规则集合](/config/rule-providers/)`。只链接“URL 一览”里存在的页面。
- 站外链接只允许指向已登记来源的域名（github.com/MetaCubeX、wiki.metacubex.one 等上游地址）。不链接任何节点服务、网盘、第三方下载站。
- 需要流程示意时，用有序列表或文本框图（`text` 代码块），并写明“示意，非真实流量”。
- 中英文之间留一个空格；字段名、命令、文件名用行内代码。

## 7. URL 一览（只能链接这些）

```
/                          /download/                 /download/windows/        /download/macos/
/download/linux/           /download/android/         /download/openwrt/        /official-links/
/versions/                 /versions/legacy/          /clients/                 /clients/clash-verge-rev/
/clients/clash-party/      /clients/cmfa/             /clients/dashboard/       /clients/compatibility/
/course/                   /course/what-is-mihomo/    /course/first-run/        /course/cli/
/course/service/           /course/client-config/     /course/update-backup/    /config/
/config/yaml/              /config/general/           /config/inbounds/         /config/outbounds/
/config/proxy-providers/   /config/proxy-groups/      /config/rules/            /config/rule-providers/
/config/geodata/           /config/dns/               /config/dns/fake-ip/      /config/dns/policy/
/config/tun/               /config/sniffer/           /config/override/         /config/controller/
/templates/                /lab/                      /lab/yaml-check/          /lab/rule-match/
/lab/config-diff/          /troubleshooting/          /troubleshooting/config-error/
/troubleshooting/no-network/   /troubleshooting/dns/  /troubleshooting/rule-not-matched/
/troubleshooting/tun/      /troubleshooting/port-conflict/   /troubleshooting/subscription-update/
/subscription/             /about/                    /sources/                  /privacy/                 /contact/
/search/
```

模板文件可直接链接：`/templates/files/<文件名>.yaml`，文件名见 `templates/` 目录。

## 8. 一页一个意图

每个 URL 只承担一个主要搜索意图（见 `docs/KEYWORD-MAP.md`）。主词“Mihomo”只由首页承担；其他页面的 title/H1 使用各自的长尾主词，不要都写成“Mihomo 教程”。相邻主题（例如 `/config/dns/` 与 `/troubleshooting/dns/`）要分工：前者讲字段与原理，后者讲现象与排查，互相链接而不是互相复述。
