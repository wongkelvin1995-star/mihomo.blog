---
title: "Mihomo Web UI：metacubexd 面板与本地安全设置"
h1: "Mihomo Web 面板：连接方式与安全边界"
description: "Web 面板不是客户端，它通过 external-controller 的 API 读写一个已经在运行的 Mihomo 内核。本页说明 metacubexd 的三种形态、上游列出的面板、只绑定本机并设置 secret 的最小配置、托管面板的风险，以及怎样关闭控制端点。"
section: clients
keyword: "Mihomo Web UI"
priority: P1
duration: 15
prereqs: ["/course/first-run/", "/config/general/"]
goals:
  - "说清 Web 面板、控制端点与内核三者的关系"
  - "写出只监听 127.0.0.1 并带 secret 的控制端点配置"
  - "理解“托管面板”意味着第三方页面在访问本机 API，并知道更稳妥的做法"
  - "知道怎样关闭控制端点、让面板失效"
applies: "metacubexd v1.281.1；Mihomo v1.19.35（稳定版）"
verify: source
sources: ["metacubexd", "wiki-web", "wiki-general", "wiki-api", "mihomo-src-config", "mihomo-repo"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/config/controller/", "/config/general/", "/troubleshooting/port-conflict/", "/clients/compatibility/"]
quiz:
  - q: "配置里不写 external-controller 会怎样？"
    a: "按 v1.19.35 源码，这个字段没有默认值，不写就不开启控制端点，任何面板都连不上，也没有 API 可供他人访问。"
  - q: "使用官方托管站点上的面板时，是谁在访问你本机的 API？"
    a: "是你浏览器里加载的那个第三方域名上的页面脚本。内核默认的 CORS 设置不限制请求来自哪个网页来源，secret 是主要防线；更稳妥的做法是用 external-ui 把面板文件放在本机，由内核自己提供页面。"
  - q: "为什么不建议把 external-controller 绑定到 0.0.0.0？"
    a: "那样控制端点会在所有网卡上监听，局域网乃至公网上能连到该端口的人都可以尝试访问。API 能读取连接记录，也有切换配置、重启等写入类操作。只在本机使用时绑定 127.0.0.1 就够了。"
client: metacubexd
---

Mihomo Web UI 指的是在浏览器里查看和操作内核的面板，最常见的是 metacubexd。它经常被当成“网页版客户端”，但它本身不转发任何流量。本页讲清面板与内核的关系、metacubexd 的三种形态，以及怎样在只监听本机、设置密钥的前提下使用它。字段细节见[控制端点配置](/config/controller/)。

## 先弄清：面板不是客户端

面板是一组网页文件。它通过内核 `external-controller` 提供的 RESTful API 读取状态、发出指令，被操作的是一个**已经在运行**的内核。

```text
浏览器里的面板页面
      │  HTTP 请求，请求头带 Authorization: Bearer <secret>
      ▼
external-controller（例如 127.0.0.1:9090）
      │
      ▼
正在运行的 mihomo 内核 ──▶ 按配置转发流量
```

以上为示意，非真实流量。由此得到两个结论：没有运行中的内核，面板什么也做不了；能访问这个 API 的人，就能看到你的连接记录并操作内核。图形客户端已经自带类似的界面，使用图形客户端的读者一般不需要另接面板。

## 上游列出的面板与 metacubexd 的三种形态

上游文档的 Web 面板页列出了 Yacd、Metacubexd、zashboard 三个。本站只核验了 metacubexd 的仓库与发行：它的 README 自述为 Mihomo 的官方面板，内核 `external-ui-url` 的默认值也指向它的预构建压缩包。

| 形态 | 面板页面由谁提供 | 内核由谁运行 | 本站提醒 |
| --- | --- | --- | --- |
| 托管面板 | 官方托管站点，或你自己托管的静态文件 | 你自己已经在运行的内核 | 页面来自第三方域名时，见下文第 4 条 |
| 桌面应用 | 应用自带 | 应用内置并管理一个内核 | 此时它相当于一个图形客户端；README 写明这些安装包未做代码签名，只应从其官方发行页获取并自行判断是否信任 |
| 一体化 Docker 服务 | 镜像自带 | 容器内置的内核 | README 自己提醒要把控制面放在可信网络内；本站不提供一键命令 |

桌面应用与 Docker 形态内置的内核版本，本站未核验。

## 本地安全的四条底线

1. **只绑定回环地址。** `external-controller` 写 `127.0.0.1:9090`。按源码，这个字段没有默认值，不写就不开启 API。metacubexd README 的托管面板示例用的是 `0.0.0.0:9090`，并同时提醒要配防火墙；只在本机使用时没有必要监听全部网卡。
2. **设置 secret。** 请求须带 `Authorization: Bearer <secret>`。注意上游文档的警告：`external-controller-unix`、`external-controller-pipe` 与 `external-doh-server` 不校验 secret。
3. **不暴露到局域网或公网。** API 既能读取连接、规则、日志，也有切换配置、重启、升级等写入类端点。
4. **弄清托管面板的含义。** 打开官方托管站点时，是那个域名上的页面脚本在向你本机的 API 发请求。按 v1.19.35 源码，`external-controller-cors` 的默认值是 `allow-origins: ['*']`、`allow-private-network: true`，即内核默认不限制请求来自哪个网页来源，secret 成了主要防线。更稳妥的做法是用 `external-ui` 把面板文件放在本机，由内核自己提供页面。

## 最小示例

```yaml
external-controller: 127.0.0.1:9090
secret: "<改成你自己的随机字符串>"
external-ui: ui
```

- 第 1 行：API 只在本机回环地址监听。
- 第 2 行：访问密钥。换成你自己生成的随机长字符串，不要沿用任何示例值。
- 第 3 行：静态面板目录，相对于配置目录；按上游文档，面板经 `API 地址/ui` 访问。该路径必须位于配置目录内，或位于 `SAFE_PATHS` 环境变量列出的目录内。

`ui` 目录里的面板文件需要你自己放进去，metacubexd 的 README 说明了怎样取得预构建文件。上游 API 文档另列有一个更新面板的端点，它属于写入类操作，本站未测试，不展开。

如果完全不打算使用托管站点，还可以把允许的来源收窄：

```yaml
external-controller-cors:
  allow-origins:
    - "http://127.0.0.1:9090"
  allow-private-network: false
```

> **未核验**：收窄来源后浏览器的实际拦截效果，本站没有在浏览器中验证；这两个字段的存在与默认值来自 v1.19.35 源码。

## 动手步骤

**独立内核用户**

1. 备份当前的 `config.yaml`。
2. 加入上面的三行，把面板文件放进配置目录下的 `ui` 目录。
3. 运行 `mihomo -t -d <配置目录>` 检查配置。
4. 重启内核。
5. 在同一台机器的浏览器里打开 `http://127.0.0.1:9090/ui`，填入 secret。
6. 先只看不改：连接、规则、日志。

**图形客户端用户**：客户端自己管理着控制端点的地址与密钥。不要为了外接面板把它改成监听 `0.0.0.0`；确实需要时，按客户端的项目文档查看它当前使用的地址与密钥。

## 预期结果

按上游文档，面板连上后应当能看到：连接列表（API 文档写明每条连接带有命中规则的类型与内容，以及经过的代理链）、规则列表与实时日志。这三项是只读的，足以回答“这条请求走了哪条规则、哪个出口”。切换配置、重启、升级内核这类操作在面板里可能一步可达，弄清影响之前不要点。

## 常见错误

| 现象 | 可能原因 | 处理 |
| --- | --- | --- |
| 面板页面打不开 | 没有写 `external-controller`；或 `ui` 目录里没有面板文件 | 补上配置并重启；检查目录内容 |
| 内核启动时报端口被占用 | 9090 已被其他程序使用 | 换一个端口，见[端口冲突](/troubleshooting/port-conflict/) |
| 提示未授权 | 填的 secret 与配置里的不一致 | 核对后重填，注意引号与空格 |
| 自己托管的面板能打开，却连不上后端 | 面板来源不在 `allow-origins` 里（metacubexd README 的排错条目） | 把面板的来源加入允许列表 |
| 托管站点连不上本机 API | README 提到浏览器会拦截 HTTPS 页面访问 HTTP 后端 | 改用 `external-ui` 本地托管 |
| 报错含 `path is not subpath of home directory or SAFE_PATHS`（源码中的错误文本） | `external-ui` 指向的目录不在配置目录内 | 移到配置目录下，或设置 `SAFE_PATHS` |

## 恢复与回退

- **关闭 API**：删除或注释 `external-controller`、`secret`、`external-ui` 几行，重启内核。控制端点不再监听，所有面板随之失效，转发功能不受影响。
- **密钥处理**：如果曾经绑定过 `0.0.0.0`，或 secret 出现在截图、聊天记录里，换一个新的。
- **浏览器残留**：托管面板会在浏览器里保存你填过的后端地址（README 提到“已保存的端点”），不再使用时清除该站点的浏览器数据。
