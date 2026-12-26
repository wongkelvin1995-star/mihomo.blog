---
title: "Mihomo rule-providers 规则集合：类型、行为与引用"
h1: "Mihomo rule-providers：规则集合的定义与引用"
description: "说明 Mihomo rule-providers 规则集合的 type、behavior、format 三个关键字段与文件内容的对应关系，强调定义之后必须用 RULE-SET 引用才生效，并给出完全离线的 inline 示例和三步核对方法。"
section: config
keyword: "Mihomo rule-providers"
priority: P0
duration: 20
prereqs: ["/config/rules/"]
goals:
  - "能区分 http、file、inline 三种集合类型并选出合适的一种"
  - "能让 behavior 与集合文件的实际内容对上"
  - "知道定义集合之后还要在 rules 里用 RULE-SET 引用"
  - "能按“下载、引用、格式”三步核对一个不生效的集合"
applies: "Mihomo v1.19.35（稳定版）"
verify: source
sources: ["wiki-rule-providers", "wiki-rules", "wiki-syntax", "mihomo-src-path", "mihomo-src-config", "mihomo-src-main"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/config/rules/", "/config/geodata/", "/config/proxy-providers/", "/troubleshooting/rule-not-matched/", "/troubleshooting/subscription-update/"]
quiz:
  - q: "只在 rule-providers 里定义了集合，没有写 RULE-SET，会生效吗？"
    a: "不会参与分流。集合只是被加载，必须在 rules 里用“RULE-SET,集合名,策略”引用，并且放在合适的顺序位置。"
  - q: "behavior 为 domain 的集合里，“+.example.com”和“*.example.com”有什么区别？"
    a: "“+.example.com”匹配根域和所有层级的子域；“*.example.com”只匹配一级子域，不含根域，也不含更深的子域。"
  - q: "mrs 格式支持哪些 behavior？"
    a: "按上游文档，只支持 domain 和 ipcidr，不支持 classical。"
---

Mihomo rule-providers 用来把一批规则放进有名字的“规则集合”，再由 `rules` 里的一行引用它。本页说明集合的类型、行为和格式怎样对应文件内容，以及集合不生效时按什么顺序核对。读完后你能写出一份完全离线的集合示例，并判断一个远程集合值不值得信任。

## 先弄清规则集合是什么

规则集合解决的是“规则太多、想分开维护”的问题：把同一类条目放进一个集合，`rules` 里只留一行。

要记住两点边界：

- **定义不等于生效。** `rule-providers` 只负责加载集合，必须在 `rules` 里写 `RULE-SET,集合名,策略` 才参与分流，而且同样遵守[自上而下、先命中生效](/config/rules/)。
- 集合里只有“条件”，没有策略。策略写在引用它的那一行。

## 最小示例

下面用 `inline` 类型把内容直接写进配置，不下载任何东西，适合学习。同样的结构见站内模板 [rule-providers-inline.yaml](/templates/files/rule-providers-inline.yaml)。

```yaml
mixed-port: 7890
allow-lan: false
mode: rule

proxy-groups:
  - name: "示例出口"
    type: select
    proxies:
      - DIRECT

rule-providers:
  demo-domains:
    type: inline
    behavior: domain
    payload:
      - "+.example.org"
      - "*.example.net"
  demo-ips:
    type: inline
    behavior: ipcidr
    payload:
      - "192.0.2.0/24"
      - "2001:db8::/32"
  demo-classical:
    type: inline
    behavior: classical
    payload:
      - "DOMAIN-SUFFIX,example.com"
      - "DST-PORT,8080"

rules:
  - RULE-SET,demo-domains,示例出口
  - RULE-SET,demo-ips,DIRECT
  - RULE-SET,demo-classical,示例出口
  - MATCH,DIRECT
```

## 字段速查

| 字段 | 取值 | 说明 |
| --- | --- | --- |
| `type` | `http` / `file` / `inline` | 必填。远程下载、本地文件、直接写在配置里 |
| `behavior` | `domain` / `ipcidr` / `classical` | 集合内容的种类，必须与实际内容一致 |
| `format` | `yaml` / `text` / `mrs` | 默认 `yaml`；`mrs` 只支持 `domain` 与 `ipcidr` |
| `url` | 地址 | `type: http` 时必填 |
| `path` | 文件路径 | 可选且不可重复；不写时文档称用 url 的 MD5 作文件名。只能位于配置目录或 `SAFE_PATHS` 列出的目录内 |
| `interval` | 秒 | 更新间隔 |
| `proxy` | 策略名 | 经指定出站下载与更新 |
| `size-limit` | 字节 | 下载大小上限，文档称默认 `0` 即不限制 |
| `header` | 请求头 | 自定义 HTTP 请求头 |
| `payload` | 列表 | 仅 `inline` 生效 |

上游文档提到可以用 `mihomo convert-ruleset` 子命令把 yaml 或 text 集合转成 `mrs`，v1.19.35 的 `main.go` 里也有这个子命令的入口。本站没有执行它，转换结果未验证。文档中的 `path-in-bundle` 等字段以你所用版本为准。

## behavior 与文件内容的对应

三种 behavior 对应三种内容。下面各给一个 `yaml` 格式的集合文件示例；`text` 格式就是去掉 `payload:` 与前面的短横线，每行一条。

`domain`：每行一个域名或域名通配符。

```yaml
payload:
  - "example.com"
  - "+.example.org"
  - ".example.net"
```

`ipcidr`：每行一个网段。

```yaml
payload:
  - "198.51.100.0/24"
  - "2001:db8::/32"
```

`classical`：每行一条不带策略的规则。按上游文档，它支持除 `RULE-SET`、`SUB-RULE` 之外的全部规则类型。

```yaml
payload:
  - "DOMAIN-KEYWORD,internal"
  - "SRC-IP-CIDR,192.0.2.10/32"
  - "DST-PORT,8080"
```

## 两套“通配符”不要混用

`domain` 集合用的是配置通用的域名通配符，与规则类型 `DOMAIN-WILDCARD` 的通配符是两套语法。

| 写法 | 用在哪里 | 匹配 `example.com` | 匹配 `a.example.com` | 匹配 `b.a.example.com` |
| --- | --- | --- | --- | --- |
| `+.example.com` | domain 集合 | 是 | 是 | 是 |
| `.example.com` | domain 集合 | 否 | 是 | 是 |
| `*.example.com` | domain 集合 | 否 | 是 | 否（`*` 只匹配一级） |
| `DOMAIN-WILDCARD,*.example.com` | `rules` 或 classical 集合 | 否 | 是 | 是（`*` 可匹配零个或多个字符） |

这张表按上游语法文档的定义推演，未运行验证。

## behavior 写错的典型现象

内核按 `behavior` 指定的方式去理解每一行。两边对不上时，要么加载时报错，要么加载成功但永远不命中；具体是哪一种，本站没有运行验证。常见的对不上：

- 把带类型前缀的 classical 内容（`DOMAIN-SUFFIX,example.com`）标成 `domain`。
- 把纯域名列表标成 `classical`，每一行都缺少类型。
- 把网段列表标成 `domain`，或反过来。
- `format: mrs` 配了 `behavior: classical`。

## 远程集合的信任与隐私

使用 `type: http` 等于**定期从第三方拉取一份会改变你流量走向的规则**。动手前想清楚：

- 维护者是谁，内容是否公开可读。集合更新后，哪些域名走代理、哪些被拒绝都可能变化，而你不会收到提示。
- 每次更新都会向集合地址发起请求，对方能看到请求来源与时间。
- 用 `size-limit` 给下载设上限；拿不准的集合，先下载下来读一遍，改用 `type: file` 引用固定的本地副本。
- 不要在 `header` 里写真实令牌后把配置分享出去。

## 动手步骤：三步核对

无论哪种客户端，一个集合不生效时都按这个顺序查：

1. **下载是否成功**：集合文件是否存在于 `path` 指向的位置、内容是不是预期的规则而不是一段报错网页。
2. **是否被引用**：`rules` 里有没有 `RULE-SET,集合名,策略`，名称是否完全一致，它前面有没有更宽的规则先命中。
3. **内容格式与 behavior 是否匹配**：对照上面的三种示例看文件内容。

**图形客户端用户**：在客户端的配置编辑或[覆写](/config/override/)入口加入集合与引用行；如果客户端或面板提供规则集合的查看入口，可以在那里确认加载状态，名称与位置以客户端为准。

**独立内核用户**：改完后先用 `mihomo -t -d <你的配置目录>` 检查配置（可执行文件名以你下载的为准）。注意检查配置时也会解析 `rule-providers`，含远程集合的配置可能因此发起下载。

## 预期结果

按上游文档与源码，应当：配置检查通过；`inline` 示例不产生任何网络请求；访问 `www.example.org` 的请求由第一行 `RULE-SET` 命中。上游 API 文档列有只读的 `/providers/rules` 端点，可用来查看已加载的集合。以上均未在本机运行验证。

## 常见错误

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 加载时报 `rule set [名称] not found` | `RULE-SET` 引用的名称没有定义 | 核对 `rule-providers` 下的键名 |
| 报路径不在配置目录或 `SAFE_PATHS` 内 | `path` 指到了配置目录之外 | 改用配置目录内的相对路径，或设置 `SAFE_PATHS` 环境变量 |
| 集合已加载但从不命中 | 没有引用，或被更靠前的规则截走，或 behavior 与内容不符 | 按“三步核对”排查 |
| 远程集合一直更新失败 | 地址不可达，或下载所经的 `proxy` 不可用 | 见[订阅与集合更新排查](/troubleshooting/subscription-update/) |

## 恢复与回退

- 删除新增的 `rule-providers` 条目和对应的 `RULE-SET` 行，两处要一起删；只删定义会导致引用报错。
- 远程集合出问题时，可以先把 `type` 改回你保存过的本地副本（`type: file`），再慢慢排查。
- `http` 类型的集合文件是下载得到的副本。清理前确认你没有把手工维护的本地集合放在同一路径。
