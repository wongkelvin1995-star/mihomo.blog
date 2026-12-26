---
title: "Clash Meta for Android（CMFA）：APK 选择与安全导入"
h1: "CMFA：Android 上的 Mihomo 图形客户端"
description: "Clash Meta for Android（CMFA）是 MetaCubeX 组织的 Android 图形客户端。本页说明 v2.11.38 的系统要求、五个 APK 怎么选、安装前如何校验、VPN 授权是怎么回事、导入链接的风险，以及卸载与撤销授权的顺序。"
section: clients
keyword: "Clash Meta for Android / CMFA"
priority: P0
duration: 15
prereqs: ["/course/what-is-mihomo/", "/clients/"]
goals:
  - "按设备架构在五个 APK 里选对一个，并在安装前比对 SHA-256"
  - "理解 Android 的 VPN 授权是系统机制，以及“私人 DNS”对 DNS 劫持的影响"
  - "识别 clash:// 与 clashmeta:// 导入链接的风险，不导入来历不明的配置"
  - "知道怎样停止服务、撤销 VPN 授权并卸载"
applies: "CMFA v2.11.38"
verify: source
sources: ["cmfa", "wiki-tun", "meta-docs", "wiki-client"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/download/android/", "/clients/compatibility/", "/course/client-config/", "/config/dns/", "/troubleshooting/dns/"]
quiz:
  - q: "不确定手机的 CPU 架构时，五个 APK 里选哪个最稳妥？"
    a: "选 universal。它覆盖全部四种架构，代价是体积明显更大。确定设备是 64 位 ARM 时选 arm64-v8a 即可。"
  - q: "网页上一个 clash://install-config?url=… 的链接，点击后会发生什么？"
    a: "按 README 的记载，这是导入配置的 URL Scheme：它会唤起应用，请求导入 url 参数指向的那份配置。配置由对方决定，可以把你的流量导向他控制的服务器，所以来历不明的链接不要点。"
  - q: "Android 开着“私人 DNS”时，为什么内核的 DNS 设置可能不生效？"
    a: "上游 TUN 文档警告：Android 开启“私人 DNS”时无法自动劫持 DNS 请求，系统的解析不会进入内核的 DNS 模块。"
client: cmfa
---

Clash Meta for Android（常简称 CMFA）是 MetaCubeX 组织仓库里的 Android 图形客户端，名字沿用了 Mihomo 的旧称 Clash Meta。本页讲 v2.11.38 的五个 APK 怎么选、安装前怎样校验、Android 的 VPN 授权意味着什么，以及导入配置时怎样保护自己。编辑组没有安装过它，不描述界面。

## 先弄清 CMFA 是什么

- **它是图形客户端，不是内核发行包。** 内核发行页里的 `mihomo-android-*` 是命令行内核，不是 APK，两者的区别见 [Android 下载说明](/download/android/)。
- **它是 MetaCubeX 自己的仓库。** 所以不在上游的“三方客户端清单”里；上游文档另有一页 Client 列表把它列在 Android 下，但那里的链接指向 Prerelease-alpha 发行页，日常使用请到发行列表里找带版本号的正式版。
- **内置内核版本没有写明。** v2.11.38 的发行说明没有内核版本这一项。README 的维护说明写道，CMFA 使用内核仓库的 `android-real` 分支，它由 Alpha 主分支与 Android 专用分支合并而来。因此不能假定它与某个稳定版内核逐字段一致，阅读本站[配置手册](/config/)时以应用内显示的内核版本为准。

## 系统要求与五个 APK

README 写明：最低 Android 5.0，推荐 Android 7.0 及以上；支持 `armeabi-v7a`、`arm64-v8a`、`x86`、`x86_64` 四种架构。

| 文件名中的架构标记 | 适用设备 | 什么时候选 |
| --- | --- | --- |
| `arm64-v8a` | 64 位 ARM 设备 | 确定是 64 位 ARM 的手机或平板 |
| `armeabi-v7a` | 32 位 ARM 设备 | 较旧的 32 位设备 |
| `x86_64` | 64 位 x86 设备 | x86 平板或模拟器 |
| `x86` | 32 位 x86 设备 | 较旧的 x86 设备或模拟器 |
| `universal` | 以上全部 | 不确定架构时；体积明显大于单架构包 |

完整文件名的形式是 `cmfa-2.11.38-meta-<架构>-release.apk`。发行页里还有一个 `output-metadata.json`，它不是安装包。

应用包名是 `com.github.metacubex.clash.meta`。安装后在系统的应用信息里核对包名，可以帮助分辨名称相近的其他应用。

## 安装前校验

1. **来源**：只从事实卡里的 GitHub 发行页获取，或使用 README 中给出的 F-Droid 入口。不使用网盘与第三方下载站。
2. **通道**：发行列表里的 `Prerelease-alpha` 被标为预发布，内容随构建更新，不建议日常使用。它的文件名同样带 `2.11.38`，区别在于中间是 `alpha` 而不是 `meta`，下载时看清这一段。
3. **摘要**：在电脑上计算 APK 的 SHA-256，与 GitHub 为该资产记录的摘要逐位比较。

```bash
sha256sum cmfa-2.11.38-meta-arm64-v8a-release.apk
```

```powershell
Get-FileHash .\cmfa-2.11.38-meta-arm64-v8a-release.apk -Algorithm SHA256
```

Android 会要求你为用来打开 APK 的应用授予“安装未知应用”权限，这是系统机制。装完以后可以把这项权限收回。

> **未核验**：本站没有核对 APK 的签名证书指纹，也没有比较 GitHub 与 F-Droid 两个渠道的构建是否相同。

## Android 上怎样接管流量

Android 应用要接管其他应用的流量，只能通过系统提供的 VPN 服务接口建立一个虚拟网卡。所以首次启动代理服务时，系统会弹出一个 VPN 连接请求，这不是 CMFA 特有的行为。

- **影响范围**：授权后，设备上的流量会先交给这个应用，由内核按配置决定怎样转发。配置是谁给的，谁就在决定你的流量去哪里。
- **互斥**：Android 同一时间只允许一个应用持有 VPN 连接，启动它会断开其他 VPN 应用。
- **私人 DNS**：上游 TUN 文档警告，Android 开启“私人 DNS”时无法自动劫持 DNS 请求。如果你的配置依赖内核的 DNS 模块（例如 fake-ip），而系统又开着私人 DNS，解析就不会按配置进行。原理见 [DNS 配置](/config/dns/)，现象排查见 [DNS 排错](/troubleshooting/dns/)。

## 导入配置与凭据保护

图形客户端一般提供“从地址导入”和“从本地文件导入”两种方式，CMFA 的具体入口以应用内为准。README 还记载了一种通过链接导入的 URL Scheme：`clash://install-config?url=<编码后的地址>` 与 `clashmeta://install-config?url=<编码后的地址>`。

这类链接要特别小心。下面是一个结构示例（域名为文档保留域名，不指向任何真实服务）：

```text
clash://install-config?url=https%3A%2F%2Fexample.net%2Funknown.yaml
```

`url=` 后面解码出来是 `https://example.net/unknown.yaml`。点击它等于请求应用导入这个地址上的配置，而那份配置可以指定全部出口服务器、DNS 与规则。判断标准只有一条：**你是否认识并信任这个地址的主人。**

- 不点击网页、群聊、二维码里来历不明的导入链接。
- 自己的配置地址等同密码，不截图、不转发，细节见[导入自己的配置](/course/client-config/)。
- 导入后先看一遍代理组、DNS 与规则的概况，再启动服务。

## 动手步骤

**图形客户端用户**

1. 按上表选定 APK，在电脑上比对 SHA-256，再传到手机安装。
2. 在系统的应用信息里核对包名。
3. 导入一份你有权使用的配置。
4. 启动服务，在系统弹出的 VPN 请求里确认。
5. 打开一个网站，在应用的连接或日志信息里确认这条请求命中的规则与出口。
6. 记下应用内显示的内核版本。

**独立内核用户**：Android 上的命令行内核不在本页范围，见 [Android 下载说明](/download/android/)。

## 预期结果

按 Android 的 VPN 机制，服务启动后系统应当提示 VPN 处于活动状态；按上游文档，规则模式下每条连接都应当能查到命中的规则与出口。只看到“已启动”而查不到任何连接记录时，先怀疑流量没有进入内核。

## 常见错误

| 现象 | 可能原因 | 处理 |
| --- | --- | --- |
| 系统提示无法安装 | APK 架构与设备不符 | 换成对应架构，或使用 `universal` |
| 装成了 alpha 构建 | 下载了 `Prerelease-alpha` 里的文件 | 卸载后改装文件名带 `meta` 的正式版 |
| 启动后其他 VPN 应用断开 | Android 只允许一个 VPN 连接 | 属于系统机制，二者择一 |
| 域名解析结果与配置不符 | 系统开着“私人 DNS” | 在系统网络设置里关闭后再比较 |
| 导入后出现陌生的节点或规则 | 点击过来历不明的导入链接 | 删除该配置，停止服务后重新导入自己的配置 |

## 恢复与回退

1. 在应用内停止服务，确认系统不再提示 VPN 处于活动状态。
2. 如果在系统的 VPN 设置里给它开过“始终开启”或“屏蔽未使用 VPN 的连接”一类选项，先关掉，否则卸载后可能无法联网。
3. 在系统的 VPN 设置里移除它的 VPN 配置，即撤销授权。
4. 卸载应用。卸载会清除应用内保存的配置，事先确认你另有来源可以重新取得。
5. 回退版本时，从发行页下载上一个正式版，校验后安装。

> **未核验**：不同厂商系统里上述设置项的名称与位置各不相同，本站未逐一核对。
