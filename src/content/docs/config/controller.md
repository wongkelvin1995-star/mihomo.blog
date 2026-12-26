---
title: "Mihomo external-controller 控制端点与 secret 安全配置"
h1: "Mihomo external-controller：API 监听、鉴权与 CORS"
description: "讲清 Mihomo external-controller 控制端点的相关字段：监听地址、secret 鉴权、TLS、Unix socket 与命名管道、默认 CORS 的风险、external-ui 面板目录，给出只监听回环地址的安全片段、只读端点清单与关闭方法。"
section: config
keyword: "Mihomo external-controller"
priority: P1
duration: 20
prereqs: ["/config/general/"]
goals:
  - "知道不写 external-controller 就没有 API"
  - "用回环地址加随机 secret 配出安全的控制端点"
  - "理解默认 CORS 允许任意来源意味着什么"
  - "分清只读端点与写入类端点，并能发出一个只读请求"
verify: source
sources: ["wiki-general", "wiki-api", "mihomo-src-config", "mihomo-src-main", "metacubexd"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/clients/dashboard/", "/config/general/", "/config/override/", "/troubleshooting/port-conflict/"]
quiz:
  - q: "配置文件里没有 external-controller 这一行，9090 端口上会有 API 吗？"
    a: "不会。按 v1.19.35 源码，这个字段没有默认值，不写就不开启控制端点；除非启动参数 -ext-ctl 或对应的环境变量另外指定了地址。"
  - q: "哪几种访问方式不校验 secret？"
    a: "按上游文档，经 external-controller-unix（Unix socket）和 external-controller-pipe（Windows 命名管道）访问 API 不校验 secret，external-doh-server 开出的 DoH 地址也不校验。"
  - q: "控制端点只监听 127.0.0.1，为什么仍然必须设置 secret？"
    a: "默认的 CORS 设置允许任意来源，你在浏览器里打开的任何网页都可以尝试向本机的这个端口发请求。只有带着正确的 Authorization 头的请求才应被接受，所以 secret 要设置并且足够随机。"
---

Mihomo external-controller 是内核对外提供的控制端点：面板和图形客户端通过它读取状态、切换节点、重载配置，也因此最需要小心。这一页说明各字段的含义与默认值、鉴权方式、默认 CORS 的风险，并给出只监听本机的安全写法与关闭方法。读完后你应当能判断自己的控制端点是否暴露过度。

## 先弄清控制端点是什么

控制端点是一套 RESTful API。按 v1.19.35 源码，`external-controller` **没有默认值，不写就没有 API**。写了之后，内核在该地址上监听 HTTP 请求。请求需要带上请求头 `Authorization: Bearer <secret>`，其中的值就是配置里的 `secret`。

图形客户端通常依靠这个接口与内置的内核通信，地址与密钥由客户端自己管理；独立运行内核并想使用 [Web 控制面板](/clients/dashboard/)时，才需要亲手配置它。

## 字段速查

| 字段 | 源码默认值 | 校验 secret | 说明 |
| --- | --- | --- | --- |
| `external-controller` | 无 | 是 | API 的监听地址 |
| `secret` | 空 | — | API 的访问密钥 |
| `external-controller-tls` | 无 | 文档未单独说明 | HTTPS 形式的 API；需要配置顶层 `tls` 的证书与私钥，并且仍须填写 `external-controller` |
| `external-controller-unix` | 无 | **否** | 经 Unix socket 提供 API |
| `external-controller-pipe` | 无 | **否** | 经 Windows 命名管道提供 API |
| `external-controller-cors` | `allow-origins: ['*']`、`allow-private-network: true` | — | API 的 CORS 标头 |
| `external-doh-server` | 无 | **否** | 在 API 端口的指定路径上开一个 DoH 服务器 |
| `external-ui` | 无 | — | 静态面板文件的目录，经“API 地址加 `/ui`”访问 |
| `external-ui-name` | 无 | — | 面板放在 `external-ui` 下的哪个子目录 |
| `external-ui-url` | 指向 metacubexd 的 gh-pages 压缩包 | — | 更新面板时的下载地址 |

`external-ui` 的路径要在配置目录内，或在 `SAFE_PATHS` 列出的目录内。启动参数 `-ext-ctl`、`-secret`、`-ext-ctl-unix`、`-ext-ctl-pipe`、`-ext-ctl-tls`、`-ext-ui` 以及对应的 `CLASH_OVERRIDE_*` 环境变量可以覆盖配置文件里的值，所以“文件里没写”不等于“一定没开”。

## 最小示例

```yaml
mixed-port: 7890
allow-lan: false
mode: rule
external-controller: 127.0.0.1:9090
secret: "<改成你自己的随机字符串>"
external-controller-cors:
  allow-origins:
    - "http://127.0.0.1:9090"
  allow-private-network: false
rules:
  - MATCH,DIRECT
```

`external-controller` 只绑定回环地址，其他设备连不上；`secret` 请换成一段足够长的随机字符串，不要用示例文字，也不要与别处的密码相同；`external-controller-cors` 把允许的网页来源从“任意”收紧为一个明确的地址，这里写的是 API 自身的来源，适用于面板文件由 `external-ui` 提供的情况。如果你用的是别处托管的面板，要把那个面板的来源写进去，是否还需要 `allow-private-network` 以该面板的说明为准。

> **未核验**：`allow-origins` 写成空列表时的行为本站没有确认，不要用空列表来表示“全部拒绝”，请写明确的来源。

## 默认 CORS 意味着什么

CORS 标头决定浏览器是否允许一个网页里的脚本读取别的来源的响应。源码默认值 `allow-origins: ['*']` 表示任何来源的网页都被允许，`allow-private-network: true` 从字段名看是允许网页访问位于本地网络的地址。合起来的效果是：你在浏览器里打开的**任意网页**都可以尝试访问本机的 API。托管在别处的面板要连上你本机的内核，也离不开这类跨来源许可。

因此，挡在前面的只有 `secret`。没有设置 `secret` 时，按鉴权的设计就不需要密钥，一个恶意网页理论上能读取你的连接记录，甚至改写配置。所以：`secret` 必须设置且足够随机，或者像上面的示例那样收紧 `allow-origins`，最好两者都做。

## 暴露面对照

| 写法 | 谁能访问 | 评价 |
| --- | --- | --- |
| 不写 `external-controller` | 没有 API | 最小暴露；面板不可用 |
| `127.0.0.1:9090` 加随机 `secret` | 本机上知道密钥的程序与网页 | 推荐 |
| `127.0.0.1:9090`，`secret` 为空 | 本机任何程序，以及你打开的任何网页 | 不要这样用 |
| `0.0.0.0:9090` 或映射到公网 | 所有能连到这台机器的设备 | 绝对不要；上游文档只说明可以这样改，没有说这样安全 |
| Unix socket 或命名管道 | 有权访问该文件或管道的本机进程，不校验密钥 | 仅在清楚其权限设置时使用 |

## 只读端点

按上游文档，下列端点用于读取状态（除特别注明外均为 `GET`）。**本站未在受控环境实测任何端点。**

| 端点 | 返回内容 |
| --- | --- |
| `/version` | 版本信息，含 `meta` 与 `version` 字段 |
| `GET /configs` | 基本运行配置：端口、`mode`、`log-level`、`allow-lan` 等 |
| `/proxies`、`/group` | 节点与代理组，含各组当前选中的成员 |
| `/providers/proxies`、`/providers/rules` | 代理集合与规则集合的信息 |
| `/rules` | 当前生效的规则列表 |
| `/connections` | 活跃连接，含目标地址、命中的规则与代理链路 |
| `/logs`、`/traffic`、`/memory` | 实时日志、流量与内存占用，也支持 WebSocket |

“只读”不等于“无害”：连接列表和日志会暴露你访问了哪些地址。此外还有写入类端点（如 `PUT /configs`、`/restart`、`/upgrade`），可以重载配置、重启或更新内核。它们确实存在，但本站不提供操作教程。

一个只读请求的例子：

```bash
# 前提：内核已在本机运行，控制端点为 127.0.0.1:9090
# 把占位符换成你配置里的 secret；Windows PowerShell 5.1 中请写 curl.exe
curl -H "Authorization: Bearer <你的secret>" http://127.0.0.1:9090/version
```

## 动手步骤

1. **图形客户端用户**：不要手动删除或改写控制端点字段，客户端自身依赖它。只需在客户端设置里核对两件事：监听地址是回环地址而不是 `0.0.0.0`，密钥不为空。
2. **独立内核用户**：按最小示例写入 `external-controller` 与 `secret`，重新启动内核。
3. 用上面的命令请求 `/version`。
4. 再故意用一个错误的密钥请求一次，确认被拒绝。
5. 需要面板时，继续阅读 [Web 控制面板](/clients/dashboard/)。

## 预期结果

按上游文档，带正确密钥的请求应当返回一段含 `meta` 与 `version` 字段的 JSON；密钥错误或缺失的请求应当被拒绝，拿不到数据。如果错误的密钥也能拿到结果，说明 `secret` 没有生效，先检查是否被启动参数或环境变量覆盖。以上为按文档的描述，本站未运行验证。

## 常见错误

- **照抄文档把地址改成 `0.0.0.0`**：整个局域网乃至公网都能尝试访问你的 API。
- **`secret` 留空或用示例文字**：等于没有鉴权。
- **以为 Unix socket、命名管道更安全就不管权限**：它们不校验密钥，安全完全取决于谁能访问那个文件或管道。
- **开了 `external-doh-server` 却忘了它不校验密钥**：能访问 API 端口的人都能用它解析域名。
- **`external-ui` 路径报错**：目录不在配置目录或 `SAFE_PATHS` 之内。
- **端口被占用**：见[端口冲突排查](/troubleshooting/port-conflict/)。

## 恢复与回退

关闭控制端点：删除 `external-controller` 以及 `external-controller-tls`、`-unix`、`-pipe` 等相关字段，然后重启内核。由于源码没有默认值，删除后按源码应当不再提供 API。重启后再请求一次 `/version`，连接失败才说明确实关掉了；若仍有响应，检查启动参数 `-ext-ctl` 与环境变量 `CLASH_OVERRIDE_EXTERNAL_CONTROLLER`。怀疑密钥泄露时，换一个新的 `secret` 并重启。
