---
title: "Mihomo 安卓下载：内核 .gz 与 CMFA 安装包的区别"
h1: "Mihomo 安卓下载：先分清内核文件与 APK"
description: "Mihomo 内核发行页里的 android 资产是命令行内核的 .gz，不是能直接安装的 APK。本页说明普通手机用户应使用图形客户端 CMFA，怎样在五个 APK 中按架构选择、校验 SHA-256，以及“安装未知应用”权限用完即关。"
section: download
keyword: "Mihomo 安卓下载"
priority: P0
duration: 10
prereqs: ["/download/"]
goals:
  - "分清内核发行页的 android .gz 与 CMFA 的 APK"
  - "能在五个 APK 里选出适合自己设备的一个，并核对 SHA-256"
  - "知道安装时用到的系统权限以及用完后怎样收回"
applies: "Mihomo v1.19.35（稳定版）；CMFA v2.11.38"
verify: source
sources: ["mihomo-release-stable", "cmfa", "wiki-startup", "wiki-client"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/clients/cmfa/", "/clients/", "/clients/compatibility/", "/course/client-config/", "/official-links/"]
quiz:
  - q: "内核发行页里文件名含 android 的 .gz 能直接装到手机上吗？"
    a: "不能。它是 gzip 压缩的命令行内核，不是 APK。普通手机用户应使用图形客户端 CMFA。"
  - q: "不确定手机架构时选哪个 APK？"
    a: "选 universal。它包含全部架构，代价是体积是单架构包的两倍多。"
faq:
  - q: "Mihomo 有 iOS 版本吗？"
    a: "上游内核发行页没有 iOS 资产。上游的三方客户端清单里有 iOS 条目，但本站没有核验其中任何一个。"
  - q: "CMFA 内置的是哪个版本的 Mihomo 内核？"
    a: "v2.11.38 的发行说明没有写明内置内核版本。它的 README 说明所用内核来自合并了 Alpha 分支的 android-real 分支，因此字段行为请以客户端实际表现为准。"
assets: android
---

搜索 Mihomo 安卓下载的人，多数想要的是一个能装到手机上的应用，但内核发行页里名字带 `android` 的文件并不是 APK。这一页先把两类文件分清，再说明普通手机用户应该使用的图形客户端 CMFA：五个 APK 怎么选、SHA-256 怎么核对、安装时会用到哪些系统权限以及怎样收回。

## 先分清两类文件

上方表格列出的是内核发行页的 android 资产。它们和 CMFA 的安装包是两回事：

| 对比项 | 内核发行页的 android 资产 | CMFA 发行页的 APK |
| --- | --- | --- |
| 文件名 | `mihomo-android-<架构>-v1.19.35.gz` | `cmfa-2.11.38-meta-<架构>-release.apk` |
| 内容 | gzip 压缩的命令行内核 | 带界面的 Android 应用 |
| 架构 | `arm64-v8`、`armv7`、`amd64`、`386` | `arm64-v8a`、`armeabi-v7a`、`x86`、`x86_64`、`universal` |
| 能否点开安装 | 不能 | 能 |
| 适合谁 | 有终端环境并清楚自己在做什么的高级用户 | 普通手机与平板用户 |
| 内核版本 | v1.19.35 | 发行说明未写明 |

> **未核验**：本站没有在任何 Android 设备上运行过命令行内核，不提供它的运行步骤。下文只讲图形客户端这条路线。

## 普通手机用户：使用 CMFA

CMFA 的全称是 Clash Meta for Android，仓库是 [MetaCubeX/ClashMetaForAndroid](https://github.com/MetaCubeX/ClashMetaForAndroid)，属于 MetaCubeX 组织。已核验版本为 v2.11.38（2026-12-12 发布），README 写明的要求是：

- Android 5.0 起可用，推荐 7.0 及以上；
- 支持 `armeabi-v7a`、`arm64-v8a`、`x86`、`x86_64` 四种架构；
- 应用包名为 `com.github.metacubex.clash.meta`。

README 里另有 F-Droid 入口。F-Droid 上的版本是否与 GitHub 发行页同步，本站未核验。更多事实见[CMFA 客户端页](/clients/cmfa/)。

## 该选哪个 APK

| 你的设备 | 选择 | 说明 |
| --- | --- | --- |
| 近几年的手机或平板 | `arm64-v8a` | 绝大多数设备属于这一类 |
| 很早期的 32 位 ARM 设备 | `armeabi-v7a` | |
| x86 架构的模拟器或少数设备 | `x86_64` 或 `x86` | |
| 拿不准 | `universal` | 包含全部架构，体积是单架构包的两倍多 |

有电脑并且已经开启 USB 调试的读者，可以用 Android 的调试工具确认架构（这是 Android 的通用做法，本站未在设备上执行）：

```bash
adb shell getprop ro.product.cpu.abi
```

输出值与 APK 文件名里的架构一一对应。没有这个条件就直接选 `universal`。

## 动手步骤

1. 打开 CMFA 的 [GitHub 发行页](https://github.com/MetaCubeX/ClashMetaForAndroid/releases)，找到 v2.11.38，下载选好的 APK。不要从搜索结果里的第三方下载站获取，识别方法见[上游入口核对](/official-links/)。
2. 核对 SHA-256。发行页为每个 APK 提供了摘要。最省事的办法是在电脑上下载并计算，一致后再传到手机：

```bash
# Linux
sha256sum cmfa-2.11.38-meta-arm64-v8a-release.apk
# macOS
shasum -a 256 cmfa-2.11.38-meta-arm64-v8a-release.apk
```

```powershell
# Windows
Get-FileHash -Algorithm SHA256 .\cmfa-2.11.38-meta-arm64-v8a-release.apk
```

3. 在手机上打开 APK。系统会要求给“打开这个 APK 的应用”（浏览器或文件管理器）授予“安装未知应用”权限，入口名称因厂商系统而异。
4. **装完立刻把这项权限关掉。** 它是按应用授予的，留着就等于允许那个应用以后继续安装其他 APK。
5. 导入你自己有权使用的配置，后续操作见[客户端配置一课](/course/client-config/)。本站没有安装过 CMFA，不描述具体的按钮与菜单。

## 预期结果

- 按发行页数据，你下载的文件名应当是 `cmfa-2.11.38-meta-<架构>-release.apk`，计算出的 SHA-256 应当与发行页显示的摘要完全一致。
- 按 README，应用应当能安装在 Android 5.0 及以上的系统上，安装后的包名是 `com.github.metacubex.clash.meta`。
- 这类客户端通常通过系统的 VPN 接口接管流量，首次启用时系统会请求确认。这是 Android 的通用机制，具体表现本站未安装核验。

## 常见错误

| 现象 | 可能原因 | 处理 |
| --- | --- | --- |
| 提示安装包与设备不兼容 | APK 架构选错 | 换 `universal`，或确认架构后重选 |
| 下载到的是 `.gz` | 进了内核发行页而不是 CMFA 发行页 | 回到 CMFA 仓库的发行页 |
| 摘要不一致 | 下载不完整，或文件不是来自上游 | 删除，不要安装 |
| 系统安全组件给出警告 | 来自应用商店以外的安装包都可能触发 | 不要关闭防护；确认来源与 SHA-256 后按系统提示自行判断 |
| 覆盖安装失败 | 设备上已有不同来源、签名不同的同名应用（Android 的通用机制） | 先备份配置，再决定是否卸载旧版 |

## 卸载与恢复

1. 在客户端里停止代理，确认系统状态栏的 VPN 标志消失。
2. 需要保留配置时，先在客户端内导出或另行备份。
3. 在系统的应用管理里卸载，包名为 `com.github.metacubex.clash.meta`。
4. 检查“安装未知应用”权限是否已经收回。

## 没有 iOS 资产

内核发行页的系统只有 `windows`、`linux`、`darwin`、`android`、`freebsd`，没有 iOS 资产，CMFA 也只面向 Android。上游的[三方客户端清单](https://wiki.metacubex.one/startup/client/client/)里列有 iOS 条目，但本站没有核验其中任何一个，不作推荐。
