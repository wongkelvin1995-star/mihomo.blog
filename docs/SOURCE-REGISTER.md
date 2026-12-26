# 来源登记与已核验事实

- 核验日期：2026-12-24
- 机器可读版本：[`data/sources.json`](../data/sources.json)（字段：sourceId、url、title、version、checkedAt、claims、license、verifyStatus）
- 站内展示：`/sources/` 页面由 `data/sources.json` 生成

本文件分两部分：**一、核验方法与发现的异常**；**二、已核验事实摘要**（写作时只能引用这里列出的事实，超出范围的内容要么去上游重新核对并补登记，要么写明“未核验”）。

## 一、核验方法与异常

### 取数方式

| 对象 | 方式 | 说明 |
| --- | --- | --- |
| 各项目发行数据 | GitHub REST API `repos/{owner}/{repo}/releases` | 读取 tag、发布时间、资产名、大小、`digest`（SHA-256）。未下载任何二进制 |
| 内核命令行参数 | 读取 tag `v1.19.35` 的 `main.go` 源码 | 取 `flag.*Var` 定义；不是 `--help` 的运行输出；其中 `-v`、`-t`、`-d` 于 2026-12-24 实际执行过 |
| 内核默认值 | 读取 tag `v1.19.35` 的 `config/config.go` 中 `DefaultRawConfig()` | 字段默认值以源码为准 |
| 配置目录规则 | 读取 tag `v1.19.35` 的 `constant/path.go` | |
| 上游文档 | 浅克隆 `MetaCubeX/Meta-Docs`，commit `ae1be0ea31418552f79529cd54d3f7333b3cf7bf`（2026-12-15） | 只读 `docs/` 下的中文 Markdown 源文件 |
| 客户端自述 | 各仓库默认分支 README 原文 | Verge Rev（dev）、Clash Party（smart_core）、CMFA（main）、metacubexd（main）、FlClash（main） |

### 发现的异常（不采信的内容）

1. **GitHub API 的仓库摘要与实际不符。** `MetaCubeX/mihomo` 的 API `description` 字段是一段与代理内核无关的 Python 项目描述，`license` 字段为 MIT；而 tag `v1.19.35` 下的 `LICENSE` 文件是 GPL-3.0，`README.md` 描述的是代理内核。本站以 tag 下的文件为准，不引用 API 摘要。
2. **上游文档首页使用玩笑式代称。** `wiki.metacubex.one` 首页把项目称作“虚空终端”，把被二次开发的原项目写成一个游戏名并链接到游戏网站。这是文档作者的代称，不能当作项目定义。站内统一写“Mihomo（旧称 Clash Meta）”。
3. **上游文档对应 Alpha 分支。** 文档首页与 Meta-Docs README 都写明文档基于 Alpha 分支，稳定版可能缺少部分功能。因此字段是否存在以文档为线索，默认值以 `v1.19.35` 源码为准；文档中出现而未在源码默认值中确认的新字段，站内标注“以你所用版本为准”。
4. **FlClash 不再自述使用 Mihomo。** 仓库已从 `chen08209/FlClash` 迁到 `concord-net/FlClash`，README 写“based on the Concord core”；Meta-Docs 在 commit `ae1be0ea` 把它移出了客户端清单。本站不把 FlClash 列为 Mihomo 客户端。
5. **Clash Party 与 CMFA 不在上游“三方客户端清单”中。** 该清单（`startup/client/client.md`）当前列有 clash-verge-rev、sparkle 等，但没有 Clash Party，也没有 CMFA（CMFA 是 MetaCubeX 组织自己的仓库）。站内关于这两者的事实只来自它们各自的仓库。
6. **客户端 README 与发行说明内含第三方服务推广。** Verge Rev、Clash Party 的 README 与发行说明里有节点服务广告。本站不引用、不转链、不采信其中任何说法。
7. **Bing 搜索结果无法取得。** 详见 `docs/COMPETITOR-RESEARCH.md`。

## 二、已核验事实摘要

### 内核发行（sourceId：mihomo-release-stable、mihomo-release-alpha、mihomo-releases）

- 最新稳定版：**v1.19.35**，发布于 2026-12-12。此前：v1.19.34（2026-11-11）、v1.19.33（2026-10-21）、v1.19.32（2026-09-30）、v1.19.31（2026-09-14）。
- 稳定版 v1.19.35 共 127 个资产，其中 124 个是内核发行包，另有 `toolchain.tar.gz`、`vendor.tar.gz`、`version.txt`。每个资产的 SHA-256 来自 GitHub API 的 `digest` 字段（稳定版发行页**没有**单独的 checksums 文件）。
- 文件名格式：`mihomo-<系统>-<架构>[-<变体>]-v1.19.35.<后缀>`。
  - 系统：`windows`、`linux`、`darwin`（macOS）、`android`、`freebsd`。
  - Windows：`.zip`；架构 `amd64`、`386`、`arm64`。amd64 有 `v1`、`v2`、`v3`、`compatible` 以及 `go120`–`go125` 变体。
  - macOS：`.gz`；`amd64`（含 `v1`/`v2`/`v3`/`compatible` 与 `go120`/`go122`/`go124` 变体）、`arm64`（含 `go120`/`go122`/`go124` 变体）。
  - Linux：`.gz`、`.deb`、`.rpm`、`.pkg.tar.zst`；架构 `amd64`、`386`、`arm64`、`armv5`、`armv6`、`armv7`、`mips*`、`loong64`（`abi1`/`abi2`）、`riscv64`、`s390x`、`ppc64le`。
  - Android：`.gz` 的**命令行内核**（`arm64-v8`、`armv7`、`amd64`、`386`），不是 APK。
  - **没有** iOS 资产，**没有**图形界面安装包。
- `Prerelease-Alpha` 是滚动预发布：只保留最新一次构建，文件名含提交短哈希（核验时为 `alpha-6256b43`，资产更新于 2026-12-23），附带 `checksums.txt`。文件名每次构建都变，所以本站不直链 Alpha 资产，只链接发行页。

### 文件名含义（sourceId：wiki-faq）

- `v1`/`v2`/`v3`：仅 amd64，表示 CPU 指令集等级（GOAMD64）。
- `go120` 等：用对应版本的 Go 编译，用于兼容较旧的系统；不带 go 标签的用最新 Go 编译。
- `abi1`/`abi2`：loong64 的 ABI 版本。
- 上游 FAQ 称：官方构建均支持 Windows 7 及以上、macOS 10.13 及以上；Linux 内核 2.6.32–3.1 的用户应使用带 `go123` 标签的构建。
- 上游 FAQ 中关于“不带标识的默认版本”和 `compatible` 的两条说明已被划掉（删除线），因此**本站不对无后缀文件与 `compatible` 文件对应哪个指令集等级下结论**，只建议不确定时选 `v1` 或 `compatible`，并以发行页说明为准。

### 命令行参数（sourceId：mihomo-src-main，tag v1.19.35）

| 参数 | 环境变量 | 源码中的说明 |
| --- | --- | --- |
| `-d <目录>` | `CLASH_HOME_DIR` | set configuration directory |
| `-f <文件>` | `CLASH_CONFIG_FILE` | specify configuration file |
| `-t` | — | test configuration and exit |
| `-v` | — | show current version of mihomo |
| `-m` | — | set geodata mode |
| `-ext-ctl <地址>` | `CLASH_OVERRIDE_EXTERNAL_CONTROLLER` | override external controller address |
| `-ext-ctl-unix` / `-ext-ctl-pipe` / `-ext-ctl-tls` | 对应 `CLASH_OVERRIDE_*` | 覆盖 Unix socket / 命名管道 / TLS 控制端点 |
| `-ext-ui <目录>` | `CLASH_OVERRIDE_EXTERNAL_UI_DIR` | override external ui directory |
| `-secret <密钥>` | `CLASH_OVERRIDE_SECRET` | override secret for RESTful API |
| `-config <base64>` | `CLASH_CONFIG_STRING` | specify base64-encoded configuration string |
| `-age-secret-key` | `CLASH_AGE_SECRET_KEY` | specify age secret key to decrypt configuration |
| `-post-up` / `-post-down` | `CLASH_POST_UP` / `CLASH_POST_DOWN` | set post-up / post-down script |

- Go 的 `flag` 包接受单横线或双横线两种写法（`-t` 与 `--t` 等价），这是 Go 标准库行为。
- 进程响应终止信号退出，响应 HUP 信号重载配置（`main.go` 中有 `termSign` 与 `hupSign` 两个分支；上游 systemd 示例用 `kill -HUP` 实现 reload）。
- 另有子命令（文档提到）：`mihomo convert-ruleset <behavior> <format> <源文件> <目标.mrs>`、`mihomo age keygen` 等。**未执行验证。**

### 配置目录（sourceId：mihomo-src-path）

- 默认配置目录：用户主目录下的 `.config/mihomo`（Windows 为 `%USERPROFILE%\.config\mihomo`）；可用 `-d` 指定。
- 默认配置文件名：`config.yaml`；可用 `-f` 指定。
- provider 的 `path`、`external-ui` 等路径必须位于配置目录内，或位于 `SAFE_PATHS` 环境变量列出的目录内（分隔符与系统 PATH 相同）。

### 默认值（sourceId：mihomo-src-config，tag v1.19.35 的 `DefaultRawConfig()`）

| 字段 | 默认值 |
| --- | --- |
| `allow-lan` | `false` |
| `bind-address` | `*` |
| `mode` | `rule` |
| `log-level` | `info` |
| `ipv6` | `true` |
| `unified-delay` | `false` |
| `tcp-concurrent` | `false` |
| `find-process-mode` | `strict` |
| `geodata-loader` | `memconservative` |
| `geo-auto-update` / `geo-update-interval` | `false` / `24`（小时） |
| `profile.store-selected` | `true` |
| `external-controller` | 无默认值（不写则不开启控制端点） |
| `external-controller-cors` | `allow-origins: ['*']`、`allow-private-network: true` |
| 端口类字段（`port`、`socks-port`、`mixed-port` 等） | 无默认值（不写则不监听） |
| `dns.enable` | `false` |
| `dns.ipv6` | `false` |
| `dns.enhanced-mode` | 普通映射模式（即 `redir-host`） |
| `dns.fake-ip-range` | `198.18.0.1/16` |
| `dns.fake-ip-filter-mode` | `blacklist` |
| `dns.use-hosts` / `dns.use-system-hosts` | `true` / `true` |
| `dns.default-nameserver` | `114.114.114.114`、`223.5.5.5`、`8.8.8.8`、`1.0.0.1` |
| `dns.nameserver` | `https://doh.pub/dns-query`、`tls://223.5.5.5:853` |
| `dns.fallback-filter` | `geoip: true`、`geoip-code: CN` |
| `tun.enable` | `false` |
| `tun.stack` | `mips` |
| `tun.auto-route` / `tun.auto-detect-interface` | `true` / `true` |
| `tun.dns-hijack` | `0.0.0.0:53` |
| `sniffer.enable` | `false` |
| `sniffer.override-destination` / `force-dns-mapping` / `parse-pure-ip` | `true` / `true` / `true` |
| `geox-url` | 指向 `MetaCubeX/meta-rules-dat` 的 release 文件 |

注意：内置默认 DNS 服务器是公共解析服务。**只要启用 `dns.enable: true` 而不自己写 `nameserver`，内核就会向这些第三方服务器发起查询。** 站内模板默认 `dns.enable: false`，需要 DNS 的示例会明确提示这一点。

### 配置字段语义（sourceId：wiki-*，对应 Meta-Docs ae1be0ea）

- **全局**：`mode` 取 `rule` / `global` / `direct`；`log-level` 取 `silent` / `error` / `warning` / `info` / `debug`；`find-process-mode` 取 `always` / `strict` / `off`；`authentication` 为 `用户:密码` 列表，作用于 http/socks/mixed 入站；`skip-auth-prefixes` 为免验证网段；`lan-allowed-ips` / `lan-disallowed-ips` 仅在 `allow-lan: true` 时生效，黑名单优先。
- **控制端点**：`external-controller` 为 RESTful API 监听地址；`secret` 为访问密钥，请求头 `Authorization: Bearer <secret>`；`external-controller-unix` 与 `external-controller-pipe` **不校验 secret**；`external-doh-server` **不校验 secret**；`external-ui` 指向静态面板目录，经 `API 地址/ui` 访问；`external-ui-url` 默认指向 metacubexd 的 gh-pages 压缩包。
- **端口**：`port`（HTTP(S)）、`socks-port`（SOCKS4/4a/5）、`mixed-port`（HTTP 与 SOCKS 共用）、`redir-port`（仅 Linux/Android 与 macOS，仅 TCP）、`tproxy-port`（仅 Linux/Android，TCP+UDP）。
- **出站通用字段**：`name`、`type`、`server`、`port` 必填；`udp` 默认 `false`；`ip-version` 取 `dual` / `ipv4` / `ipv6` / `ipv4-prefer` / `ipv6-prefer`，默认 `dual`；`dialer-proxy`、`interface-name`、`routing-mark`、`tfo`、`mptcp`、`smux`。
- **内置出站**：`DIRECT`、`REJECT`、`REJECT-DROP`、`PASS`、`COMPATIBLE`（文档另有 `PASS-RULE`）。
- **proxy-providers**：`type` 取 `http` / `file` / `inline`；`url`（http 必填）；`path`（受 HomeDir 与 SAFE_PATHS 限制）；`interval`（秒）；`proxy`（经指定代理下载）；`size-limit`；`header`；`health-check`（`enable`、`url`、`interval`、`timeout`、`lazy`、`expected-status`）；`override`（`additional-prefix`、`additional-suffix`、`proxy-name` 等）；`filter` / `exclude-filter` / `exclude-type`；`payload`。集合文件内容可为 YAML（`proxies:`）、URI 列表或 Base64。
- **proxy-groups**：`type` 有 `select`、`url-test`、`fallback`、`load-balance`、`relay`；通用字段 `proxies`、`use`、`url`、`interval`、`lazy`（默认 `true`）、`timeout`（毫秒）、`max-failed-times`（默认 5）、`filter`、`exclude-filter`、`exclude-type`、`include-all`、`include-all-proxies`、`include-all-providers`、`expected-status`、`hidden`、`icon`、`disable-udp`。`load-balance` 的 `strategy`：`round-robin`、`consistent-hashing`、`sticky-sessions`。文档注：健康检查只检查组内 `proxies` 字段的代理，不检查通过 `use` 引入的集合代理。代理组内的 `interface-name` 与 `routing-mark` 已弃用。
- **rules**：自上而下匹配，先命中者生效。类型包括 `DOMAIN`、`DOMAIN-SUFFIX`、`DOMAIN-KEYWORD`、`DOMAIN-WILDCARD`、`DOMAIN-REGEX`、`GEOSITE`、`IP-CIDR`（`IP-CIDR6` 为别名）、`IP-SUFFIX`、`IP-ASN`、`GEOIP`、`SRC-*`、`DST-PORT`、`SRC-PORT`、`IN-PORT`、`IN-TYPE`、`IN-USER`、`IN-NAME`、`PROCESS-NAME`、`PROCESS-PATH`（及 WILDCARD/REGEX 变体）、`UID`、`NETWORK`、`DSCP`、`RULE-SET`、`AND`/`OR`/`NOT`、`SUB-RULE`、`MATCH`。`DOMAIN-SUFFIX,google.com` 匹配 `google.com` 及其子域，不匹配 `content-google.com`。`no-resolve` 只对目标 IP 类规则有效，用于跳过为匹配而做的 DNS 解析；若更早的规则已触发解析，后面带 `no-resolve` 的规则仍会参与匹配。UDP 请求遇到不支持 UDP 的节点时会继续向下匹配。v1.19.35 更新说明写明“规则匹配时域名一律转为小写”。
- **rule-providers**：`type` 取 `http` / `file` / `inline`；`behavior` 取 `domain` / `ipcidr` / `classical`；`format` 取 `yaml` / `text` / `mrs`（默认 `yaml`；`mrs` 仅支持 `domain` 与 `ipcidr`）；`interval`（秒）；`proxy`；`size-limit`；`header`；`payload`（仅 inline）。`classical` 支持除 `RULE-SET`、`SUB-RULE` 之外的全部规则类型。`domain` 集合内容使用域名通配符（`+.`、`*.`、`.`）。
- **域名通配符**（用于 fake-ip-filter、nameserver-policy、hosts、domain 规则集合等，不同于规则里的 `DOMAIN-WILDCARD`）：`*` 只匹配一级；`+.example.com` 匹配根域及所有子域；`.example.com` 匹配所有子域但不含根域。
- **DNS**：`enhanced-mode` 取 `fake-ip` / `redir-host`；`fake-ip-filter-mode` 取 `blacklist` / `whitelist` / `rule`；`default-nameserver` 只能写 IP，用来解析其他 DNS 服务器的域名；`nameserver-policy` 优先于 `nameserver` / `fallback`，键支持通配符、`geosite:`、`rule-set:`；`proxy-server-nameserver` 只用来解析代理节点域名；`direct-nameserver` 用于直连出口的解析；配置 `fallback` 后默认启用 `fallback-filter`；`fallback-filter.geosite` 已废弃；`respect-rules` 让 DNS 连接遵守路由规则，需同时配置 `proxy-server-nameserver`。服务器写法：UDP、`tcp://`、`tls://`、`https://`、`quic://`、`system`、`dhcp://`、`rcode://`。
- **DNS 流程**（文档流程图的要点）：域名规则命中代理时，域名直接交给代理，不在本地解析；需要匹配目标 IP 类规则时才触发解析；解析时先看 `nameserver-policy`，未命中再用 `nameserver`，若配置了 `fallback` 则并发查询并经 `fallback-filter` 取舍。
- **TUN**：`stack` 取 `system` / `gvisor` / `mixed` / `mips`；`auto-route` 自动设置路由；`auto-redirect` 仅 Linux 且需 `auto-route`；`auto-detect-interface` 自动选择出口网卡；`dns-hijack` 把匹配的 DNS 请求导入内部 DNS 模块；`strict-route` 的平台行为；`device` 在 macOS 只能以 `utun` 开头；文档警告：macOS/Windows 无法自动劫持发往局域网的 DNS 请求，Android 开启“私人 DNS”时无法自动劫持。`dns-mode`、`congestion-controller` 等为文档（Alpha）新增字段，稳定版是否支持未逐一确认。
- **sniffer**：只支持 `HTTP`、`TLS`、`QUIC`；`force-dns-mapping` 对 redir-host 识别的流量强制嗅探；`parse-pure-ip` 对未获取到域名的流量嗅探；`override-destination` 是否用嗅探结果作为实际访问目标；`force-domain`、`skip-domain`、`skip-src-address`、`skip-dst-address`。
- **API**（文档列出的只读类端点）：`/version`、`/configs`（GET）、`/proxies`、`/group`、`/rules`、`/connections`、`/providers/proxies`、`/providers/rules`、`/logs`、`/traffic`、`/memory`。写入类端点（`PUT /configs`、`/restart`、`/upgrade` 等）存在，本站不提供操作教程。**未在受控环境实测任何端点。**

### 客户端与面板

| 项目 | 已核验版本 | 发布日期 | 已核验事实 |
| --- | --- | --- | --- |
| Clash Verge Rev（`clash-verge-rev/clash-verge-rev`） | v2.6.0 | 2026-12-15 | 发行说明：内核升级至 Mihomo v1.19.35；Windows 不再支持 Win7。README：支持 Windows、Linux、macOS 11+。资产：Windows x64/arm64 安装包（含内置 WebView2 版）、macOS dmg（aarch64/x64）、Linux deb/rpm（amd64、arm64、armhf）。GPL-3.0 |
| Clash Party（`mihomo-party-org/clash-party`，旧称 Mihomo Party） | v2.0.6 | 2026-12-20 | README：内置 Smart 内核与 Mihomo 内核、覆写、WebDAV 备份、Sub-Store 集成。资产同时以 `clash-party-*` 与 `mihomo-party-*` 两套文件名提供（大小相同）。发行说明分组：Windows 10/11、Windows 7/8、macOS 11+、macOS 10.15+（catalina 包）、Linux。**发行说明未写内置 Mihomo 版本。** GPL-3.0 |
| CMFA（`MetaCubeX/ClashMetaForAndroid`） | v2.11.38 | 2026-12-12 | README：Android 5.0 起，推荐 7.0+；架构 armeabi-v7a、arm64-v8a、x86、x86_64；包名 `com.github.metacubex.clash.meta`；README 有 F-Droid 入口。资产：四种架构 APK + universal APK，均有 SHA-256。**发行说明未写内置内核版本。** GPL-3.0 |
| metacubexd（`MetaCubeX/metacubexd`） | v1.281.1 | 2026-12-22 | README 自述为 Mihomo 的官方面板；三种形态：托管面板（连接你自己的 Mihomo）、桌面应用（内置内核）、一体化 Docker 服务。`external-ui-url` 默认值指向它的 gh-pages 压缩包。MIT（API 字段） |
| FlClash（`concord-net/FlClash`） | v0.9.7 | 2026-12-20 | README 自述基于 Concord 内核。**不列为 Mihomo 客户端。** |

上游文档的 Web 面板页（`startup/web.md`）列出：Yacd、Metacubexd、zashboard。后两者以外的面板本站未核验。

### 上游政策（sourceId：wiki-home）

- 上游文档首页写明：任何与 MetaCubeX 无关的下游项目名称中不得包含 mihomo 一词。这是 Mihomo Party 改名 Clash Party 的背景（改名原因本站未找到项目方的正式公告，站内只陈述“现名与旧称”这一事实）。
- 本站是学习指南而非下游软件项目，站名为描述性名称，并在每页页脚声明与 MetaCubeX 无隶属关系。

## 三、未核验或未测试（站内必须如实标注）

- 2026-12-24 在 Windows amd64 上用校验过 SHA-256 的 v1.19.35 执行过 `-v`，以及三份演示模板与两份对照配置的 `-t`（记录见 `data/kernel-checks.json`）。**没有启动过内核**，关于运行行为的“预期结果”都是按源码与文档写的，不是实测输出。
- 只下载过 `mihomo-windows-amd64-v1-v1.19.35.zip` 这一个资产：大小与 SHA-256 与 GitHub 接口的 `digest` 一致；其中的 exe 没有 Authenticode 签名。其他资产都没有下载。
- 没有安装任何图形客户端，站内不描述具体按钮位置与界面文字，只讲各客户端共有的概念与核对项。
- 没有对任何代理协议、节点或订阅服务做连通测试，本站不对任何网络服务的可用性作出表述。
- OpenWrt 上的各类插件（OpenClash、nikki 等）只确认其出现在上游客户端清单中，未核验版本与安装方式。
- `meta-rules-dat` 仓库只确认它是内核默认 `geox-url` 指向的来源，未核验其数据内容与许可证。
