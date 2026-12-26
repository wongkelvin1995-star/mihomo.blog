---
title: "Mihomo 官网与 GitHub 入口：怎样识别真正的上游"
h1: "Mihomo 官网、GitHub 与文档入口核对"
description: "Mihomo 没有本站能确认的独立官网域名，上游对外的权威入口是 GitHub 仓库、发行页与文档站 wiki.metacubex.one。本页用一张表列出已核验的上游地址，并教你从域名、跳转与 SHA-256 三个方面识别冒充官网的下载站。"
section: download
keyword: "Mihomo 官网 / Mihomo GitHub"
priority: P0
duration: 8
goals:
  - "记住上游的三个权威入口：源码仓库、发行页、文档站"
  - "能用域名、下载跳转与 SHA-256 判断一个下载站是否可信"
  - "知道搜索摘要与仓库摘要可能与实际内容不符，应以仓库内的文件为准"
verify: source
sources: ["mihomo-repo", "mihomo-releases", "mihomo-release-stable", "mihomo-release-alpha", "wiki-home", "meta-docs", "metacubexd", "cmfa", "verge-rev", "clash-party"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/download/", "/versions/", "/clients/", "/sources/", "/about/"]
quiz:
  - q: "想下载 Mihomo 内核，最终应该落在哪个地址上？"
    a: "github.com/MetaCubeX/mihomo 的发行页。任何下载链接最后都应当指向这个仓库的 releases 路径。"
  - q: "怎样确认从别处拿到的内核文件没有被替换？"
    a: "文件名要能在上游发行页找到，并且自己计算出的 SHA-256 与发行页上该文件的摘要完全一致。"
faq:
  - q: "Mihomo 官网是哪个？"
    a: "本站没有发现上游另设独立的官网域名。上游对外的权威入口是 GitHub 上的 MetaCubeX/mihomo 仓库及其发行页，以及仓库 README 指向的文档站 wiki.metacubex.one。"
  - q: "本站是 Mihomo 官方网站吗？"
    a: "不是。本站是独立的中文学习指南，与 MetaCubeX 没有隶属关系，不发布软件，下载链接全部指向上游 GitHub 发行页。"
  - q: "为什么搜索结果里的仓库简介看起来和代理内核无关？"
    a: "核验时 GitHub API 返回的仓库摘要字段与仓库实际内容不符。判断项目是什么，应以对应版本标签下的 README 与 LICENSE 文件为准，而不是摘要。"
---

搜索“Mihomo 官网”或“Mihomo GitHub”的人，想要的其实是一个可以放心下载的入口。先给结论：本站没有发现上游另有独立的“官网”域名，上游对外的权威入口是 GitHub 仓库、它的发行页，以及仓库 README 指向的文档站。这一页列出已核验的地址，并教你识别冒充官网的下载站。

## 先弄清“官网”指什么

Mihomo 是 MetaCubeX 组织维护的开源代理内核，旧称 Clash Meta。它的“官方”体现在三处：

1. **源码仓库**：代码、README 与许可证所在的地方。tag `v1.19.35` 下的 `LICENSE` 文件是 GPL-3.0。
2. **发行页**：预编译内核的唯一上游来源，每个文件都带有 SHA-256 摘要。
3. **文档站**：仓库 README 的 Docs 一节指向 `wiki.metacubex.one`。

图形客户端各有自己的仓库，其中 Clash Verge Rev 与 Clash Party 是三方项目，不属于 MetaCubeX。

## 上游入口一览

下表地址均取自本站的来源登记，核验日期为 2026-12-24：

| 入口 | 地址 | 归属 | 用来做什么 |
| --- | --- | --- | --- |
| 内核源码仓库 | [github.com/MetaCubeX/mihomo](https://github.com/MetaCubeX/mihomo) | MetaCubeX | 看 README、许可证与源码 |
| 内核发行列表 | [MetaCubeX/mihomo/releases](https://github.com/MetaCubeX/mihomo/releases) | MetaCubeX | 下载内核、看历史版本 |
| 稳定版 v1.19.35 | [releases/tag/v1.19.35](https://github.com/MetaCubeX/mihomo/releases/tag/v1.19.35) | MetaCubeX | 当前已核验的稳定版 |
| Alpha 预发布 | [releases/tag/Prerelease-Alpha](https://github.com/MetaCubeX/mihomo/releases/tag/Prerelease-Alpha) | MetaCubeX | 滚动构建，不建议日常使用 |
| 文档站 | [wiki.metacubex.one](https://wiki.metacubex.one/) | MetaCubeX | 查配置字段，内容针对 Alpha 分支 |
| 文档源码 | [MetaCubeX/Meta-Docs](https://github.com/MetaCubeX/Meta-Docs) | MetaCubeX | 核对文档的修改历史 |
| Web 面板 metacubexd | [MetaCubeX/metacubexd](https://github.com/MetaCubeX/metacubexd) | MetaCubeX | README 自述为 Mihomo 的官方面板 |
| Android 客户端 CMFA | [MetaCubeX/ClashMetaForAndroid](https://github.com/MetaCubeX/ClashMetaForAndroid) | MetaCubeX | 下载 APK |
| Clash Verge Rev | [clash-verge-rev/clash-verge-rev](https://github.com/clash-verge-rev/clash-verge-rev) | 三方项目 | 桌面图形客户端 |
| Clash Party | [mihomo-party-org/clash-party](https://github.com/mihomo-party-org/clash-party) | 三方项目 | 桌面图形客户端，旧称 Mihomo Party |

两个三方客户端的 README 与发行说明里含有第三方服务推广，本站不引用，也不采信其中的说法。

## 怎样识别冒充“官网”的下载站

| 检查项 | 可信的表现 | 应当警惕的表现 |
| --- | --- | --- |
| 域名 | 下载链接的域名是 `github.com`，路径以 `/MetaCubeX/mihomo/releases/` 开头 | 域名里带 mihomo、clash 字样却自称“官网”；链接指向网盘或自建服务器 |
| 跳转 | 点击下载后落在 GitHub 发行页或其文件地址 | 中途经过广告页、短链接，或要求先关注、登录、付费 |
| 文件名 | 与发行页一致，形如 `mihomo-<系统>-<架构>-v1.19.35.<后缀>` | 自行改名、重新打包，或是 `.exe` 安装器 |
| SHA-256 | 自己算出的摘要与发行页上该文件的摘要完全一致 | 不提供摘要，或提供的摘要在发行页查不到 |
| 说法 | 明确写出“非官方”并给出上游地址 | 自称唯一官网、官方中文版，或捆绑节点服务 |

上游内核发行页没有图形界面安装包，也没有 iOS 资产。看到“Mihomo 官方安装器”“Mihomo iOS 官方版”之类的说法，可以直接判定不是上游的内核发行物。

## 别被摘要误导：两处已记录的异常

核验过程中，本站遇到两处容易让人误判的地方，在[来源与核验](/sources/)里也有登记：

- **仓库摘要与实际内容不符。** GitHub API 为 `MetaCubeX/mihomo` 返回的 `description` 字段是一段与代理内核无关的 Python 项目描述，`license` 字段显示 MIT；而 tag `v1.19.35` 下的 `README.md` 描述的是代理内核，`LICENSE` 是 GPL-3.0。搜索引擎与聚合站常直接抓取这类摘要，所以摘要不能当作项目定义。
- **文档首页使用玩笑式代称。** 文档站首页把项目称作“虚空终端”，并把原项目写成一个游戏名。这是文档作者的代称，不是项目的正式名称。

遇到说法互相矛盾时，以对应版本标签下的文件为准：README、LICENSE、源码与发行资产列表。

## 动手核对一遍

1. 在浏览器地址栏手动输入 `github.com/MetaCubeX/mihomo`，不要点搜索结果里的广告位。
2. 进入发行页，确认最新稳定版是否仍是 v1.19.35；如果已有更新的版本，以发行页为准，本站的记录见[版本记录](/versions/)。
3. 找到与你系统对应的文件，记下它的 SHA-256。
4. 下载后在本机计算摘要并比对，各系统的命令见 [Windows](/download/windows/)、[macOS](/download/macos/)、[Linux](/download/linux/) 下载页。

按发行页数据，稳定版 v1.19.35 应当列有 127 个资产，其中 124 个是内核发行包；这一版没有单独的校验文件，摘要取自 GitHub 为每个资产记录的 `digest`。

## 本站与上游的关系

本站是独立的中文学习指南，不是 MetaCubeX 官方网站，也不是软件发布者。上游 README 写明：任何与 MetaCubeX 无关的下游项目，名称中不得包含 mihomo 一词。本站不是下游软件项目，站名是描述性名称；站内所有下载链接都直接指向上游 GitHub，不提供镜像、网盘或重新打包的文件。发现本站内容与上游不一致时，请以上游为准，并通过[纠错页](/contact/)告诉我们。
