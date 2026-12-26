---
title: "Mihomo fake-ip 与 redir-host：两种模式怎么选"
h1: "Mihomo fake-ip：工作方式、过滤与残留处理"
description: "对比 Mihomo 的 fake-ip 与 redir-host 两种 enhanced-mode，说明 fake-ip-range 默认网段、fake-ip-filter 的三种过滤模式与写法，以及关闭内核后系统里残留假 IP 的现象和处理办法。"
section: config
keyword: "Mihomo fake-ip"
priority: P1
duration: 15
prereqs: ["/config/dns/"]
goals:
  - "能说出 fake-ip 与 redir-host 的差别，并知道源码默认是哪一种"
  - "看到 198.18.x.x 的地址时知道它是什么"
  - "能用三种 fake-ip-filter-mode 把域名排除在 fake-ip 之外"
  - "知道关闭内核后假 IP 残留的现象与处理办法"
applies: "Mihomo v1.19.35（稳定版）"
verify: source
sources: ["wiki-dns", "wiki-syntax", "wiki-general", "wiki-api", "mihomo-src-config"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/config/dns/", "/config/dns/policy/", "/config/tun/", "/config/sniffer/", "/troubleshooting/dns/"]
quiz:
  - q: "开启 fake-ip 后，某个域名解析出 198.18.0.5，是解析出错了吗？"
    a: "不是。198.18.0.1/16 是 fake-ip-range 的默认网段，这个地址是内核分配的占位地址，真实目标由内核按映射还原。"
  - q: "v1.19.35 源码里 enhanced-mode 的默认值是什么？"
    a: "redir-host（源码里称为普通映射模式）。fake-ip 需要显式写出才会启用。"
  - q: "fake-ip-filter-mode 为 whitelist 时，列表里的域名会怎样？"
    a: "只有匹配列表的域名才返回 fake-ip，其余域名返回真实解析结果。这与默认的 blacklist 正好相反。"
---

Mihomo fake-ip 是内核 DNS 的一种工作模式：不把真实 IP 交给程序，而是先发一个占位地址。本页对比它与默认的 redir-host，说明假 IP 网段、过滤列表的三种模式，以及关闭内核后“地址残留”的处理。读完后你能判断自己的场景要不要用 fake-ip，并知道出问题时先清什么。

## 先弄清两种模式

`dns.enhanced-mode` 有两个取值。v1.19.35 源码的默认值是 `redir-host`，`fake-ip` 要显式写出才启用。

| 对比项 | `redir-host`（默认） | `fake-ip` |
| --- | --- | --- |
| 程序拿到的地址 | 真实解析结果 | `fake-ip-range` 里的一个占位地址 |
| 内核怎样知道连接对应的域名 | 依靠“解析结果 → 域名”的映射 | 依靠“占位地址 → 域名”的映射 |
| 应答是否要等上游 DNS | 要等真实结果 | 可以先应答，真实解析留到需要时 |
| 程序拿到的地址离开内核是否可用 | 可用 | 不可用，只有流量经过内核时才有意义 |
| 依赖真实 IP 的程序 | 不受影响 | 需要把相关域名放进过滤列表 |
| 关闭内核后的残留 | 一般没有特殊问题 | 缓存里的占位地址会失效，见下文 |

> **说明**：表中“工作方式”几行是对两种模式通行原理的概括，字段名、取值与默认值来自上游文档与源码；本站没有运行内核观察实际应答。

两个要点：

- **看到 `198.18.x.x` 不是解析出错。** `fake-ip-range` 默认是 `198.18.0.1/16`，属于保留给测试用途的地址段，不会与公网地址冲突。按源码，这个字段必须是 IPv4 网段，TUN 网卡的 IPv4 地址也取自它。
- **fake-ip 通常与 [TUN](/config/tun/) 或透明代理配合。** 只用系统代理时，浏览器等程序把域名直接交给代理端口，不先向内核 DNS 查询，fake-ip 的影响有限。

## 最小示例

```yaml
mixed-port: 7890
allow-lan: false

profile:
  store-fake-ip: false

dns:
  enable: true
  enhanced-mode: fake-ip
  fake-ip-range: 198.18.0.1/16
  fake-ip-filter-mode: blacklist
  fake-ip-filter:
    - "+.lan.test"            # 示例：一个内部域名后缀
    - "printer.example.net"   # 示例：一台需要真实 IP 的设备
  default-nameserver:
    - "<你信任的 DNS 服务器 IP>"
  nameserver:
    - "<你选择并信任的 DoH 地址>"
```

- 明确写出 `nameserver`。启用 `dns.enable: true` 而不写它，内核会使用内置的公共 DNS 服务器，见 [DNS 配置](/config/dns/)。
- `profile.store-fake-ip` 为 `true` 时，按上游文档会保存映射表，域名再次连接时沿用原来的占位地址。源码默认配置里没有开启它。
- 单独这段配置并不会让系统的 DNS 请求进入内核，还需要 TUN 的 `dns-hijack` 或你自己把 DNS 指向内核的 `listen` 地址。

## 过滤列表的三种模式

`fake-ip-filter` 决定哪些域名不走 fake-ip，含义随 `fake-ip-filter-mode` 变化：

| 模式 | 列表里的域名 | 其余域名 | 列表写法 |
| --- | --- | --- | --- |
| `blacklist`（默认） | 返回真实 IP | 返回 fake-ip | 域名通配符，也可写 `geosite:名称`、`rule-set:名称` |
| `whitelist` | 返回 fake-ip | 返回真实 IP | 同上 |
| `rule` | 按每行的动作决定 | 由最后的 `MATCH` 决定 | 与路由规则相同的语法，动作写 `fake-ip` 或 `real-ip` |

`rule` 模式的写法（片段，需并入已有配置）：

```yaml
dns:
  fake-ip-filter-mode: rule
  fake-ip-filter:
    - DOMAIN-SUFFIX,lan.test,real-ip
    - DOMAIN,printer.example.net,real-ip
    - MATCH,fake-ip
```

按 v1.19.35 源码，`rule` 模式只接受域名类规则（`DOMAIN`、`DOMAIN-SUFFIX`、`DOMAIN-KEYWORD`、`DOMAIN-WILDCARD`、`DOMAIN-REGEX`、`GEOSITE`、`RULE-SET`）和 `MATCH`，动作只能是 `fake-ip` 或 `real-ip`，否则加载报错。被引用的规则集合 behavior 须为 `domain` 或 `classical`。

源码默认的过滤列表有三项：`dns.msftncsi.com`、`www.msftncsi.com`、`www.msftconnecttest.com`，都是 Windows 用来检测网络连通性的主机名。自己写了 `fake-ip-filter` 之后，默认项是否还保留，本站没有核验；需要它们时请一并写上。

## 哪些域名常需要放进过滤列表

这里只给判断方法，不列具体应用清单：

- **局域网里的设备名与内部域名。** 它们本来就该解析成局域网地址，拿到占位地址后程序会连不上设备。
- **拿到 IP 后要自己使用它的程序。** 例如把解析结果写进别的配置、拿去做连通性检测、或与对端核对地址的程序。
- **系统的网络连通性检测。** 源码默认项就属于这一类。

判断办法：某个程序只在开启 fake-ip 后异常，而且它访问的域名解析成了 `198.18.x.x`，就把这个域名加入过滤列表再试。

## 动手步骤

**图形客户端用户**

1. 在客户端文档里确认它的 DNS 模式选项对应 `enhanced-mode` 的哪个取值，以及当前生效的是哪一个。
2. 需要排除域名时，通过客户端的设置或[覆写](/config/override/)入口追加 `fake-ip-filter` 条目，改动前先备份。

**独立内核用户**

1. 备份 `config.yaml`，加入上面的示例并替换占位符。
2. 用 `mihomo -t -d <你的配置目录>` 检查配置（可执行文件名以你下载的为准）。
3. 重载后，用系统自带的查询工具向内核的 DNS 监听地址分别查一个普通域名和一个过滤列表里的域名。

## 预期结果

按上游文档与源码，应当：普通域名得到 `198.18.x.x` 段内的地址；过滤列表里的域名得到真实解析结果；通过内核发起的连接能照常按规则分流。本站没有运行验证，以上是按字段语义的推断。

## 常见错误

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 关闭内核后，一些域名暂时打不开 | 系统或程序缓存了占位地址，内核不在时这些地址无处可去 | 见“恢复与回退” |
| 局域网设备按名称访问失败 | 设备名被分配了占位地址 | 把对应域名或后缀加入过滤列表 |
| 报 `fake-ip-range must be a IPv4 prefix` | `fake-ip-range` 写成了 IPv6 网段 | IPv6 用 `fake-ip-range6`，以你所用版本为准 |
| `rule` 模式加载报 `invalid action` | 动作没有写成 `fake-ip` 或 `real-ip` | 改正动作 |
| 开了 fake-ip 但程序拿到的仍是真实 IP | 程序的 DNS 请求没有进入内核，或域名在过滤列表里 | 核对 DNS 请求的去向与过滤列表 |

## 恢复与回退

1. 把 `enhanced-mode` 改回 `redir-host`（或删掉这一行）并重载，即回到源码默认模式。
2. 清除残留的占位地址：
   - 清空操作系统的 DNS 缓存。Windows 可在终端执行 `ipconfig /flushdns`；其他系统的命令因版本和所用解析服务而异，请查阅系统文档。
   - 重启仍然异常的程序，浏览器等程序有自己的 DNS 缓存。
   - 上游 API 文档列有 `POST /cache/fakeip/flush`，说明为清除 fakeip 缓存。它属于写入类端点，本站没有运行验证，也不提供操作步骤。
3. 仍未恢复时，断开并重新连接网络，或重启系统。更多现象见 [DNS 排错](/troubleshooting/dns/)。
