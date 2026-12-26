---
title: "Mihomo proxy-providers 代理集合：字段、格式与凭据安全"
h1: "Mihomo proxy-providers：把节点列表放到集合里"
description: "Mihomo proxy-providers 代理集合详解：http、file、inline 三种类型，url、path、interval、health-check、filter、override 等字段，集合文件的三种内容格式，以及配置地址作为凭据的安全清单和不含远程地址的离线练习示例。"
section: config
keyword: "Mihomo proxy-providers"
priority: P0
duration: 20
prereqs: ["/config/outbounds/"]
goals:
  - "说清代理集合与直接写 proxies 的区别"
  - "读懂 type、path、interval、health-check、filter、override 等字段"
  - "用 file 或 inline 类型搭一个不联网的练习配置"
  - "把配置地址当作凭据来保管"
verify: source
sources: ["wiki-proxy-providers", "mihomo-src-path", "wiki-proxy-groups", "wiki-api"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/config/proxy-groups/", "/config/override/", "/troubleshooting/subscription-update/", "/course/update-backup/"]
quiz:
  - q: "http 类型的集合不写 path 会怎样？"
    a: "按上游文档，path 可选，不填时内核用 url 的 MD5 作为文件名保存。写了 path 的话，它必须位于配置目录或 SAFE_PATHS 列出的目录内。"
  - q: "为什么说集合的 url 等同于密码？"
    a: "拿到这个地址的人就能取得其中全部节点的连接信息。所以它不应出现在截图、聊天记录或公开的问题反馈里，分享配置前要换成占位符。"
  - q: "集合的 proxy 字段填了一个只包含该集合节点的代理组，第一次启动时可能出什么问题？"
    a: "此时集合还没有下载过，组里没有可用节点，下载请求无路可走，这是“先有鸡还是先有蛋”的问题。应当填 DIRECT，或填一个直接写在主配置 proxies 里的节点。"
---

Mihomo proxy-providers（代理集合）把节点列表从主配置里拿出去，放到一个外部来源，由内核读取并定时更新。这样主配置里只留你自己写的代理组和规则，节点变动时不必动它。这一页讲集合的三种类型、各字段含义、集合文件的内容格式，以及把配置地址当作凭据保管的做法。读完后你应当能写出一个不联网的练习集合。

## 代理集合是什么

`proxies` 是把节点逐个写在主配置里；`proxy-providers` 则只写“到哪里去取节点”。代理组通过 `use` 引入集合，集合里的节点与手写节点一样可供选择。每个集合有一个不可重复的名称，文档建议不要与代理组重名。

## 字段速查

| 字段 | 取值或单位 | 说明 |
| --- | --- | --- |
| `type` | `http` / `file` / `inline` | 必填，来源类型 |
| `url` | 地址 | `http` 类型需要填写 |
| `path` | 文件路径 | 可选，不可重复；不填时以 url 的 MD5 作文件名 |
| `interval` | 秒 | 更新集合的间隔 |
| `proxy` | 出站名称 | 经指定代理下载与更新 |
| `size-limit` | 字节 | 下载文件的大小上限，默认 0 即不限制 |
| `header` | 映射 | 自定义 HTTP 请求头 |
| `health-check.enable` | `true` / `false` | 是否启用健康检查 |
| `health-check.url` | 地址 | 检查时经每个节点真实访问的地址 |
| `health-check.interval` / `timeout` | 秒 / 毫秒 | 检查间隔与超时 |
| `health-check.lazy` | 默认 `true` | 没有使用该集合的节点时不做测试 |
| `health-check.expected-status` | 状态码 | 期望的 HTTP 响应状态 |
| `filter` / `exclude-filter` | 关键词或正则 | 保留或排除名称匹配的节点 |
| `exclude-type` | 用 `\|` 分隔的类型 | 按节点类型排除，不支持正则 |
| `override` | 映射 | 统一改写集合内节点的字段 |
| `payload` | 节点列表 | 仅 `inline` 类型生效；文档称 http 或 file 解析失败时也可作备用 |

`path` 受安全路径限制：按源码与文档，只能位于配置目录（即 `-d` 指定的目录）内，想放到别处要通过 `SAFE_PATHS` 环境变量追加。`override` 支持 `additional-prefix`、`additional-suffix`（给节点名加前后缀）、`proxy-name`（按正则替换名称），以及 `udp`、`ip-version`、`dialer-proxy` 等通用字段。文档里还有 `override-expr` 等较新的写法，以你所用版本为准。

## 三种类型怎么选

| 节点从哪来 | `type` | 是否联网 | 适合 |
| --- | --- | --- | --- |
| 一个需要定时拉取的地址 | `http` | 是 | 节点列表由服务方维护并会变动 |
| 配置目录里的一个本地文件 | `file` | 否 | 自己维护节点，或离线学习 |
| 直接写在主配置的 `payload` 里 | `inline` | 否 | 节点很少，又想用上 `override`、`filter` |

## 最小示例

下面的示例不含任何远程地址，用于练习结构：

```yaml
mixed-port: 7890
allow-lan: false
mode: rule
external-controller: 127.0.0.1:9090
secret: "<改成你自己的随机字符串>"

proxy-providers:
  local-file:
    type: file
    path: ./providers/local-nodes.yaml
    health-check:
      enable: false
  inline-demo:
    type: inline
    override:
      additional-prefix: "[内联] "
    payload:
      - name: "示例节点-B"
        type: ss
        server: "<你的服务器地址>"
        port: 443
        cipher: "<服务端使用的加密方式>"
        password: "<你的密码>"

proxy-groups:
  - name: "手动选择"
    type: select
    use:
      - local-file
      - inline-demo
    proxies:
      - DIRECT

rules:
  - MATCH,手动选择
```

`local-file` 从配置目录下的 `providers/local-nodes.yaml` 读节点，需要你先建好这个文件；`inline-demo` 的节点写在 `payload` 里，并被加上名称前缀；两个集合都由“手动选择”组通过 `use` 引入。`http` 类型多出下面几个字段：

```yaml
# 片段：http 类型。url 本身就是凭据，这里只放占位符
proxy-providers:
  remote-nodes:
    type: http
    url: "<你的配置地址>"
    path: ./providers/remote-nodes.yaml
    interval: 3600
    proxy: DIRECT
    health-check:
      enable: true
      url: "<你有权访问的检测地址>"
      interval: 300
      timeout: 5000
      lazy: true
```

## 集合文件的三种内容格式

按上游文档，集合文件的内容可以是：

1. **YAML**：顶层一个 `proxies:`，下面是节点列表，写法与主配置相同。
2. **URI 列表**：每行一条以协议名开头的分享链接。
3. **Base64**：把 URI 列表整体做 Base64 编码后的文本。

三种格式不能混写在同一个文件里；后两种不需要 `proxies:` 这一层。

## proxy 字段与“先有鸡还是先有蛋”

`proxy` 决定集合经哪个出站去下载。如果把它指向一个只包含该集合节点的代理组，第一次启动时集合还没下载，组里没有节点，下载请求就无路可走。稳妥的写法是 `proxy: DIRECT`；确实需要经代理下载时，填一个直接写在主配置 `proxies` 里的节点。

## 凭据安全清单

- `url` 等同于密码：拿到它的人能取得全部节点信息。不要让它出现在截图、聊天记录或公开的问题反馈里。
- `header` 里的 `Authorization` 等请求头同样是凭据。
- `path` 指向的缓存文件含完整的节点信息，要与配置文件同等保管，备份和同步时一并考虑。
- 控制端点的 `/providers/proxies` 会返回集合内容，所以[控制端点](/config/controller/)必须设置 `secret`。
- 分享配置求助前，把 `url`、`server`、`password` 全部换成占位符。
- `override` 里不要写 `skip-cert-verify: true`，那会让集合里所有节点跳过证书校验。

## 动手步骤

1. 在配置目录下新建 `providers` 文件夹，放入一个只含占位符节点的 `local-nodes.yaml`，内容是 `proxies:` 加节点列表。
2. **图形客户端用户**：客户端里的“订阅”通常是整份配置文件，与内核的代理集合不是一回事；要练习本页内容，把示例存成一份本地配置导入即可。
3. **独立内核用户**：把示例写进配置文件并重新加载。
4. 确认代理组里出现了两个集合带来的节点。

## 预期结果

按上游文档，`GET /providers/proxies` 应当返回 `local-file` 与 `inline-demo` 两个集合及各自的节点列表，其中内联节点的名称应当带有前缀。占位符节点无法连接，这里只验证结构。以上为按文档的描述，本站未运行验证。

## 常见错误

- **路径不被接受**：`path` 指到了配置目录之外，又没有设置 `SAFE_PATHS`。
- **代理组是空的**：`filter` 写得太严，或集合文件格式混用，导致没有节点；按文档，空组会回退为等效直连的 `COMPATIBLE`。
- **两个集合用了同一个 `path`**：文档要求不可重复。
- **更新一直失败**：见[订阅更新失败排查](/troubleshooting/subscription-update/)。

## 恢复与回退

删除集合时，同时把代理组 `use` 里对它的引用去掉。`path` 指向的缓存文件里仍有节点信息，删除集合后请检查它是否还在，不再需要时手动删除。改动前先备份主配置，出错时整份还原。
