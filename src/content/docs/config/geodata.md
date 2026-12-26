---
title: "Mihomo GeoIP 与 GeoSite 数据文件：字段与更新"
h1: "Mihomo GeoIP / GeoSite：数据文件、字段与更新"
description: "解释 Mihomo 的 GEOIP、GEOSITE、IP-ASN 规则依赖哪些本地数据文件，geodata-mode、geo-auto-update、geox-url 等字段在 v1.19.35 源码中的默认值，以及离线环境和更新失败时的处理思路。"
section: config
keyword: "Mihomo GeoIP / GeoSite"
priority: P1
duration: 15
prereqs: ["/config/rules/"]
goals:
  - "知道 GEOIP、GEOSITE、IP-ASN 规则各自依赖哪个数据文件"
  - "能读懂 geodata-mode、geo-auto-update、geox-url 等字段及其默认值"
  - "能在离线环境里预先放好数据文件"
  - "能在 GEO 数据与 rule-providers 之间做取舍"
applies: "Mihomo v1.19.35（稳定版）"
verify: source
sources: ["wiki-general", "wiki-rules", "mihomo-src-config", "mihomo-src-main", "mihomo-src-path"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/config/rules/", "/config/rule-providers/", "/config/general/", "/troubleshooting/rule-not-matched/", "/troubleshooting/config-error/"]
quiz:
  - q: "geo-auto-update 在 v1.19.35 源码里的默认值是什么？"
    a: "false，即默认不自动更新；geo-update-interval 默认 24，单位是小时，只有开启自动更新后才有意义。"
  - q: "GEOSITE 把某个域名归到某个分类，能说明这个域名“就是”那一类吗？"
    a: "不能。分类数据由第三方维护，是维护者的整理结果，可能过期或有误，不是事实判定。"
  - q: "离线环境里怎样使用 GEOIP 规则？"
    a: "提前在能联网的机器上取得数据文件，按内核识别的文件名放进配置目录，并保持 geo-auto-update 为 false。"
---

Mihomo GeoIP / GeoSite 规则不是凭空判断“这个 IP 属于哪里、这个域名属于哪类”，而是查本地的数据文件。本页说明这些文件是什么、相关字段的默认值、数据从哪里来，以及离线或更新失败时怎么办。读完后你能判断自己的规则是否依赖这些文件，并知道该把文件放在哪里。

## 先弄清数据文件是什么

`GEOIP`、`GEOSITE`、`IP-ASN` 三类规则都要查表：给一个 IP 查国家代码或 ASN，给一个域名查它属于哪些分类。这张“表”就是配置目录里的数据文件。

两点边界：

- **数据是第三方维护的。** 内核只负责查表。分类结果是维护者的整理，可能滞后或有误，不是事实判定。
- **不只是规则会用到。** 除了这三类规则，DNS 等位置的 `geosite:`、`geoip:` 引用也要查这些文件；按源码，配置了 `dns.fallback` 时，`fallback-filter` 默认启用的 geoip 判断同样会加载 GeoIP 数据。

v1.19.35 源码默认的下载地址指向 `MetaCubeX/meta-rules-dat` 仓库的 release 文件。

> **未核验**：`meta-rules-dat` 的数据内容、上游数据来源与许可证，本站没有核验，只确认它是内核默认 `geox-url` 指向的位置。

## 字段速查

| 字段 | 默认值（v1.19.35） | 作用 |
| --- | --- | --- |
| `geodata-mode` | 上游文档：`false` | GEOIP 用哪种文件：`false` 用 mmdb 类文件，`true` 用 dat 文件。命令行参数 `-m` 也可设置 |
| `geodata-loader` | `memconservative` | GEO 文件的加载方式：`standard` 或为小内存设备优化的 `memconservative` |
| `geo-auto-update` | `false` | 是否自动更新数据文件 |
| `geo-update-interval` | `24` | 自动更新间隔，单位小时 |
| `geox-url` | 见下表 | 各数据文件的下载地址 |

`geox-url` 的四个键、源码默认地址里的文件名，以及内核在配置目录里识别的文件名：

| 键 | 默认下载的文件 | 配置目录里的文件名 | 谁会用到 |
| --- | --- | --- | --- |
| `mmdb` | `geoip.metadb` | `geoip.metadb`（源码也识别 `Country.mmdb`、`geoip.db`） | `GEOIP`（`geodata-mode: false`） |
| `geoip` | `geoip.dat` | `GeoIP.dat` | `GEOIP`（`geodata-mode: true`） |
| `geosite` | `geosite.dat` | `GeoSite.dat` | `GEOSITE` |
| `asn` | `GeoLite2-ASN.mmdb` | `ASN.mmdb` | `IP-ASN` |

文件名取自 v1.19.35 的 `constant/path.go`，查找时不区分大小写。上游文档示例里的 `geox-url` 地址与源码默认值不同（文档示例走的是一个 CDN 镜像），以你实际的配置和所用版本为准。

## 最小示例

示例把默认值显式写出来，方便核对；分类名与国家代码用占位符，换成你确认存在于数据文件里的值。

```yaml
mixed-port: 7890
allow-lan: false
mode: rule

geodata-mode: false
geodata-loader: memconservative
geo-auto-update: false
geo-update-interval: 24

proxy-groups:
  - name: "示例出口"
    type: select
    proxies:
      - DIRECT

rules:
  - "GEOSITE,<分类名>,示例出口"
  - "GEOIP,<国家代码>,DIRECT"
  - MATCH,示例出口
```

不建议为了“看起来完整”而改写 `geox-url`。确实需要自定义地址时，只指向你信任并能长期维护的来源。

## 与 rule-providers 的取舍

| 对比项 | GEO 数据文件 | rule-providers |
| --- | --- | --- |
| 内容由谁决定 | 数据维护者，一个文件包含大量分类 | 你选的每个集合，或你自己写 |
| 能否直接阅读 | dat 与 mmdb 是二进制，不便直接读 | yaml 与 text 可直接读；mrs 是二进制 |
| 更新方式 | `geo-auto-update` 统一更新 | 每个集合各自的 `interval` |
| 离线使用 | 预先放好文件 | `inline` 或 `file` 类型天然离线 |
| 适合的情况 | 需要“按国家代码”或大类粗分 | 条目少、要求可审阅、需要精确控制 |
| 主要风险 | 分类滞后或误归类时难以察觉 | 集合多时顺序与维护成本上升 |

两者可以混用：先用自己写的集合处理确定的条目，再用 GEO 规则粗分，最后 `MATCH` 兜底。

## 动手步骤

**图形客户端用户**

1. 先在客户端文档里确认：它把内核的配置目录放在哪里、数据文件由谁管理、是否提供更新入口。
2. 需要改字段时，通过客户端的配置编辑或[覆写](/config/override/)入口修改，不要直接改客户端生成的运行时文件。

**独立内核用户**

1. 确认配置目录：默认是用户主目录下的 `.config/mihomo`，或你用 `-d` 指定的目录。
2. 联网环境：保留默认 `geox-url`，让内核按需获取。v1.19.35 源码的注释表明，数据的加载与下载发生在解析 `rules` 与 `rule-providers` 的阶段。
3. 离线环境：在能联网且你信任的机器上取得文件，按上表“配置目录里的文件名”放进配置目录，保持 `geo-auto-update: false`。
4. 用 `mihomo -t -d <你的配置目录>` 检查配置（可执行文件名以你下载的为准）。

> **未核验**：每种文件具体在什么时机下载、下载失败后内核是报错退出还是继续运行，本站没有运行验证。

## 预期结果

按上游文档与源码，应当：数据文件出现在配置目录；配置检查不报 GEO 相关错误；启动日志里有一行说明当前 geodata 加载器的信息。上游 API 文档称只读端点 `/rules` 的返回里，`GEOIP` 与 `GEOSITE` 规则带有条目数量字段，可用来确认数据确实被读到。以上均未在本机运行验证。

## 常见错误与更新失败的排查

| 现象 | 可能原因 | 处理 |
| --- | --- | --- |
| 配置加载时报 GEO 文件相关错误 | 文件不存在且下载失败，或文件损坏 | 确认下载地址在你的网络里可达；离线则手动放置文件 |
| 自动更新一直失败 | `geox-url` 地址不可达 | 检查地址；不要随手换成来历不明的镜像 |
| `GEOSITE` 规则加载失败或从不命中 | 分类名拼错，或你的数据文件里没有这个分类 | 核对分类名；不同来源的数据文件分类不一定相同 |
| 规则命中结果与预期不符 | 数据滞后，或该条目被归到了别的分类 | 对确定的条目改用自己写的规则，放在 GEO 规则之前 |
| 改了 `geodata-mode` 后行为变化 | 切换后使用的是另一种文件，内容不一定相同 | 确认对应文件存在并已更新 |

按这个顺序排查更新失败：文件是否存在 → 文件大小与修改时间是否合理 → 下载地址在当前网络里能否访问 → 内核日志里与下载有关的报错。表中的现象是按字段语义整理的排查线索，不是本站复现过的故障。

## 恢复与回退

- 更新后出现问题：把更新前备份的数据文件放回配置目录并重载。建议在手动更新前先复制一份旧文件。
- 改过 `geox-url` 或 `geodata-mode`：删除这些字段即回到源码默认值。
- 不想再依赖 GEO 数据：把相关规则换成自己维护的[规则集合](/config/rule-providers/)，再移除 `GEOIP`、`GEOSITE`、`IP-ASN` 规则。
