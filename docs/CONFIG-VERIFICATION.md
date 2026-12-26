# 配置、模板与工具的验证记录

- 记录日期：2026-12-24
- 对应内核：Mihomo v1.19.35（稳定版）
- 一句话结论：**7 份模板通过了语法与安全规则检查，其中 3 份本地演示模板另外通过了 v1.19.35 内核的 `-t` 配置检查；没有启动过内核，没有做任何联网测试。**

## 一、验证分层

| 层次 | 回答的问题 | 本项目是否做了 | 方式 |
| --- | --- | --- | --- |
| YAML 语法 | 文本是否为合法的 YAML | 做了 | `scripts/validate-templates.mjs`、单元测试 |
| 引用关系 | 规则指向的策略、代理组成员、RULE-SET 引用的集合是否都存在 | 做了 | 同上（`src/lib/yaml-check.ts` 的静态检查） |
| 安全默认值 | 是否只监听回环、是否含真实地址或凭据、是否擅自开启 TUN / DNS | 做了 | `scripts/validate-templates.mjs` |
| 内核语义 | 所用版本的内核是否接受配置（`mihomo -t`） | **部分做了** | 3 份本地演示模板，`scripts/kernel-check.mjs`；占位模板与正文片段没有做 |
| 运行行为 | 请求是否按预期命中规则、从预期出口出去 | **没有** | 未运行 |
| 连通性 | 节点、订阅、DNS 服务器是否可达 | **没有，也不会做** | 本站不对任何网络服务的可用性作出表述 |

### 内核配置检查记录（2026-12-24）

经站长同意，下载并执行了上游内核。只执行了 `-v` 与 `-t`，没有启动代理，没有使用管理员权限。

| 项目 | 内容 |
| --- | --- |
| 文件 | `mihomo-windows-amd64-v1-v1.19.35.zip`，来自上游 GitHub 发行页 |
| 大小 | 22436760 字节，与发行数据一致 |
| SHA-256 | `41c6bb95874d4975a4438e7afbebbb148cfc3167bf81d421a7243ceb9a338962`，本机计算，与 GitHub 接口的 digest 一致；核对一致后才解压 |
| 解压结果 | 只有 `mihomo-windows-amd64-v1.exe`，SHA-256 `91252a65f22b21fe9185872f38b58e793c994bd2a3749df2327612c827eef292`，没有 Authenticode 签名 |
| `-v` 输出 | `Mihomo Meta v1.19.35 windows amd64 with go1.26.12 Sat Dec 12 09:36:16 UTC 2026 / Use tags: with_gvisor` |
| 环境 | Windows 10 Pro，amd64；每份配置使用独立的临时目录，没有读写默认配置目录 |

演示模板：

| 模板 | 文件 SHA-256 | 退出码 | 最后一行输出 |
| --- | --- | --- | --- |
| `minimal-local.yaml` | `49ddc7b50b1e1836…` | 0 | `configuration file <配置目录>/config.yaml test is successful` |
| `rules-demo.yaml` | `de060874942136f7…` | 0 | `configuration file <配置目录>/config.yaml test is successful` |
| `rule-providers-inline.yaml` | `51711ced133a2af8…` | 0 | `configuration file <配置目录>/config.yaml test is successful` |

对照（故意写错的测试夹具，应当被拒绝，用来确认检查有效）：

| 夹具 | 文件 SHA-256 | 退出码 | 内核报的错误 |
| --- | --- | --- | --- |
| `hints-references.yaml` | `83f717ed14a5d38e…` | 1 | `proxy 节点A is the duplicate name` |
| `invalid-tab-indent.yaml` | `e359b11c186a986e…` | 1 | `yaml: line 3: found character that cannot start any token` |

- 检查后，各配置目录里除 `config.yaml` 外没有出现其他文件。没有监听网络流量，因此不对“`-t` 是否会联网”下结论。
- 对照夹具 `hints-references.yaml` 里有多处错误，内核只报出第一处；本站的 YAML 检查工具会一次列出多处提示，两者互补。
- 完整输出（去掉时间戳与本机路径）在 `data/kernel-checks.json`。

**这项检查没有说明的事**：监听是否成功、规则是否按预期命中、其他系统与架构上的表现、任何联网行为。

### 什么时候需要重跑

记录绑定了模板文件的 SHA-256。模板内容（包括注释）一旦改变，`npm run validate-templates` 会失败，页面上的“已过内核 -t 检查”标签也会自动退回“只做过语法验证”。上游发布新稳定版后也应当重跑：

```bash
# 先从上游发行页下载并核对 SHA-256，脚本不会替你下载
npm run kernel-check -- --kernel <内核可执行文件的路径>
npm run validate-templates
```

占位模板需要先替换 `<…>`，不在脚本的检查范围内。不要用管理员身份运行，不要让检查过程去拉取未知的 provider。

## 二、模板校验结果

命令：`node scripts/validate-templates.mjs`（2026-12-24，Node 26.13.0，yaml 2.9.1）。机器可读记录在 `data/template-checks.json`。

| 模板 | 类型 | 结果 | 说明 |
| --- | --- | --- | --- |
| `minimal-local.yaml` | 本地演示 | 通过 | 只有 `mixed-port` 与 `MATCH,DIRECT` |
| `proxy-groups-demo.yaml` | 占位模板 | 通过 | 节点在 192.0.2.0/24；健康检查地址为占位符 |
| `rules-demo.yaml` | 本地演示 | 通过 | 策略只指向 DIRECT / REJECT |
| `dns-fields-demo.yaml` | 占位模板 | 通过 | `dns.enable: false`；服务器地址为占位符 |
| `rule-providers-inline.yaml` | 本地演示 | 通过 | inline 集合，不联网 |
| `tun-explained.yaml` | 占位模板 | 通过 | `tun.enable: false` |
| `override-backup-demo.yaml` | 占位模板 | 通过 | 引用本地文件，无远程地址 |

首次运行时 `tun-explained.yaml` 被误报（脚本把 `tcp://any:53` 当成了网址），已修正检查规则后全部通过。

脚本检查的内容：清单与文件一致；语法无错误；规则与代理组的引用都能解析；`allow-lan` 显式为 `false`；TUN 与 DNS 未启用；控制端点不在非回环地址；没有 `skip-cert-verify: true`；凭据类字段只能是占位符；网址、域名、IP 只能是占位符、保留域名或文档保留网段；文件头注明“适用”与“验证程度”；本地演示类模板不含占位符与节点。

模板文件是唯一数据源：`/templates/` 页面上显示的代码、`/templates/files/*.yaml` 下载到的文件、校验脚本读取的文件是同一份，页面上的 SHA-256 在构建时由文件内容计算。

## 三、正文中的 YAML 示例

- 5 组正文由写作时的脚本逐块解析过（各组交回时报告全部代码块可解析），但这属于一次性检查，没有纳入 `npm run verify`。
- 正文示例遵守 `docs/CONTENT-GUIDE.md` 的安全默认值：`allow-lan: false`、控制端点在 `127.0.0.1` 且带占位符 `secret`、服务器与凭据使用占位符、域名与 IP 使用保留值。
- 机器扫描（2026-12-24）：正文中出现的非保留 IPv4 只有 `/config/dns/` 页列出的内核内置默认 DNS 服务器地址（作为事实陈述，不是推荐）；站外链接只指向 github.com、wiki.metacubex.one、go.dev。

## 四、事实来源与默认值

字段默认值取自 tag `v1.19.35` 的 `config/config.go`（`DefaultRawConfig`），命令行参数取自同一 tag 的 `main.go`。完整列表见 `docs/SOURCE-REGISTER.md`。写作中另外确认或发现的几处：

| 事项 | 结论 |
| --- | --- |
| `global-ua` 默认值 | 源码为 `clash.meta/<版本>`，上游文档写的是 `clash.meta`；站内以源码为准并指出差异 |
| `sniffer.override-destination` | 源码默认 `true`，上游文档示例写 `false`；站内如实指出并建议显式写出 |
| `tun.stack` | 源码默认 `mips`（与文档一致） |
| `tun.dns-mode`、`congestion-controller` | 存在于 v1.19.35 的配置结构体中，行为未核验，站内标注“以你所用版本为准” |
| `relay` 代理组 | 上游文档标为已弃用，站内按此陈述并指向 `dialer-proxy` |
| Clash Verge Rev 的覆写与备份 | README 的表述是“增强（Merge 和 Script）”与“WebDav 配置备份和同步”，站内照此引用 |

## 五、实验室工具的测试

### 单元测试

命令：`npm test`（`node --test tests/*.test.ts`），2026-12-24：**36 项全部通过，0 失败**。

| 文件 | 覆盖内容 |
| --- | --- |
| `tests/yaml-check.test.ts`（14 项） | 有效配置、锚点与合并键；Tab 缩进、重复键、缩进错位、未闭合引号并校验行号；空输入、仅注释、顶层非映射、多文档；超出大小上限；别名炸弹；自定义标签不执行；不安全设置与引用关系的提示；全部模板回归；不回显 `secret` 的值 |
| `tests/rule-match.test.ts`（12 项） | 解析（注释、引号、`rules:` 行）；DOMAIN、DOMAIN-SUFFIX 边界（`notexample.com`）、DOMAIN-KEYWORD；顺序决定结果；大小写；未模拟规则导致“不确定”；无 MATCH；格式错误；条数上限；主机名规范化与非法输入 |
| `tests/diff.test.ts`（10 项） | 相同文本；增删改与行号；一侧为空；CRLF 与 LF；40 轮随机文本往返一致；差异过大时退化；超限拒绝；顶层字段切分；疑似凭据行计数 |

测试夹具在 `tests/fixtures/`：2 个有效样例、3 个无效样例、2 个边界样例（别名炸弹、自定义标签）、2 个提示样例。

首次运行有 3 项失败并已修复：解析错误没有带出行号（改为从偏移量计算）；一条针对“仅注释”输入的断言与解析库的实际行为不符（改为断言返回空文档）。

### 浏览器实测（本地预览，2026-12-24）

| 工具 | 实测项 | 结果 |
| --- | --- | --- |
| YAML 语法检查 | 三个示例的输出；错误带行列；清除 | 符合预期 |
| | 输入含 `<img onerror>` 与 `<script>` | 未被当作 HTML 渲染，结果区没有生成任何 `img` / `script` 节点 |
| | 本地存储、会话存储、Cookie、网址 | 均为空，网址不变 |
| | 页面发起的请求 | 只有本站的样式与脚本文件，没有站外请求，输入后没有新增请求 |
| 规则匹配模拟 | 7 种输入（域名、完整网址、IP、HTML 片段、空）与调换顺序 | 符合预期；IP 与非法输入给出说明；未模拟规则在前时标“不确定” |
| | 存储与请求 | 无存储写入，无额外请求 |
| 配置差异对比 | 示例；注入输入；交换；清除 | 符合预期；输入不被渲染为 HTML；疑似凭据只报数量，结论区不回显内容 |
| 下载中心筛选器 | 系统 / 架构 / 类型 / 变体组合，重置 | 124 → 31（Windows）→ 1（Windows arm64）→ 0（无此组合并给出提示）→ 重置后 124 |
| 模板库 | 文件端点 | `/templates/files/*.yaml` 共 7 个文件随构建生成 |

以上是本地预览环境的结果。正式环境的响应头（CSP 等）由 Cloudflare 根据 `public/_headers` 下发，需要部署后在浏览器里再确认一次，见 `docs/QA-REPORT.md`。

## 六、工具的能力边界（站内已写明）

- YAML 检查使用通用解析库，不是内核；“字段提示”来自常见字段表与引用关系检查，不完整。
- 规则模拟只支持 DOMAIN、DOMAIN-SUFFIX、DOMAIN-KEYWORD、MATCH，不涉及 DNS、IP、规则集合、嗅探与代理组选择。
- 差异对比是纯文本比较，不理解 YAML 语义。
- 三个工具都不能替代 `mihomo -t`，更不能替代真实连接的验证。
