---
title: "Mihomo 规则怎么写：匹配顺序、类型与策略"
h1: "Mihomo 规则：顺序、类型与回归用例"
description: "讲清 Mihomo 规则一行的结构、自上而下先命中生效的顺序、常用规则类型的分组和 no-resolve 的准确含义，并提供一张可逐条核对的回归用例表，方便你在改动规则前后确认分流是否符合预期。"
section: config
keyword: "Mihomo 规则"
priority: P0
duration: 20
prereqs: ["/config/yaml/", "/config/proxy-groups/"]
goals:
  - "能读懂并写出“类型,内容,策略[,附加参数]”结构的规则行"
  - "能按“自上而下、先命中生效”推断一个请求会落到哪一行"
  - "能说清 no-resolve 跳过的是什么、不跳过什么"
  - "能为自己的规则准备回归用例表，并在改动后逐条复查"
applies: "Mihomo v1.19.35（稳定版）"
verify: source
sources: ["wiki-rules", "wiki-syntax", "wiki-proxies", "mihomo-src-config", "mihomo-release-stable"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/config/rule-providers/", "/config/geodata/", "/config/proxy-groups/", "/lab/rule-match/", "/troubleshooting/rule-not-matched/"]
quiz:
  - q: "规则 DOMAIN-SUFFIX,example.com 会不会匹配 notexample.com？"
    a: "不会。后缀按域名层级的边界匹配：它匹配 example.com 本身和它的所有子域，不匹配只是字符串结尾相同的 notexample.com。"
  - q: "把 MATCH 写在规则列表第一行会怎样？"
    a: "MATCH 无条件匹配所有请求，而规则是自上而下、先命中生效，所以它后面的所有规则都不会再被用到。"
  - q: "给 IP-CIDR 规则加上 no-resolve 之后，域名请求还可能命中它吗？"
    a: "可能。no-resolve 只是不为了这条规则去触发 DNS 解析；如果更早的规则已经触发过解析，这条规则仍会用已得到的 IP 参与匹配。"
  - q: "规则里的策略可以填哪些东西？"
    a: "节点名、代理组名，或内置出站（DIRECT、REJECT、REJECT-DROP、PASS、COMPATIBLE）。名称必须已经存在，否则加载配置时会报错。"
---

Mihomo 规则决定每一个连接交给哪个出口：直连、拒绝，还是某个代理组。本页讲清一行规则的结构、匹配顺序和常用类型，并给出一张回归用例表。读完后，你应当能在改动规则之前先写下“哪个请求应命中哪一行”，改完再逐条核对。

## 先弄清一行规则的结构

`rules` 是一个列表，每一项是一行用英文逗号分隔的文本：

```text
类型,内容,策略[,附加参数]
```

- **类型**：决定拿请求的哪一部分来比较，例如域名、目标 IP、端口、进程名。
- **内容**：要比较的值。`MATCH` 没有内容，写成 `MATCH,策略`。
- **策略**：命中后交给谁。可以是 `proxies` 里的节点名、`proxy-groups` 里的代理组名，或内置出站 `DIRECT`、`REJECT`、`REJECT-DROP`、`PASS`、`COMPATIBLE`。
- **附加参数**：上游文档列出 `no-resolve` 与 `src`，都只对目标 IP 类规则有效。

匹配时有三条要记住：

1. 自上而下逐行比较，**先命中的那一行生效**，后面的不再看。
2. 请求是 UDP，而命中的节点不支持 UDP（例如节点没有开启 `udp`）时，按上游文档会继续向下匹配。
3. v1.19.35 的更新说明写明：规则匹配时域名一律转为小写，域名大小写不影响命中。

## 最小示例

下面的示例只用内置出站，不含任何节点，适合对着读顺序。站内模板 [rules-demo.yaml](/templates/files/rules-demo.yaml) 也提供了一份可对照的规则示例。

```yaml
mixed-port: 7890
allow-lan: false
mode: rule

proxy-groups:
  - name: "示例出口"
    type: select
    proxies:
      - DIRECT        # 学习用：只放内置出站；实际使用时换成你的节点或代理集合

rules:
  - DOMAIN,ads.example.com,REJECT              # 第 1 行
  - DOMAIN-SUFFIX,cdn.example.com,DIRECT       # 第 2 行
  - DOMAIN-SUFFIX,example.com,示例出口          # 第 3 行
  - DOMAIN-KEYWORD,internal,DIRECT             # 第 4 行
  - IP-CIDR,192.0.2.0/24,DIRECT,no-resolve     # 第 5 行
  - IP-CIDR,198.51.100.0/24,DIRECT             # 第 6 行
  - MATCH,示例出口                              # 第 7 行
```

## 常用规则类型分组

| 分组 | 类型 | 比较什么 | 备注 |
| --- | --- | --- | --- |
| 域名类 | `DOMAIN` | 完整域名 | 最精确 |
| | `DOMAIN-SUFFIX` | 域名后缀 | `example.com` 匹配自身与所有子域，不匹配 `notexample.com` |
| | `DOMAIN-KEYWORD` | 域名里的关键字 | 范围宽，容易误伤 |
| | `DOMAIN-WILDCARD` | 通配符 | 只支持 `*`（零个或多个字符）和 `?`（一个字符），与配置其他位置的域名通配符不同 |
| | `DOMAIN-REGEX` | 正则表达式 | |
| | `GEOSITE` | 数据文件里的域名分类 | 依赖本地数据，见 [GeoIP / GeoSite](/config/geodata/) |
| 目标 IP 类 | `IP-CIDR` | 目标 IP 网段 | `IP-CIDR6` 是它的别名 |
| | `GEOIP` | 目标 IP 所属国家代码 | 依赖本地数据 |
| | `IP-ASN` | 目标 IP 所属 ASN | 依赖本地数据 |
| 来源与端口类 | `SRC-IP-CIDR` | 来源 IP 网段 | 多台设备共用内核时才有意义 |
| | `DST-PORT` | 目标端口 | 可写范围，如 `8000-8100` |
| | `NETWORK` | `tcp` 或 `udp` | |
| 进程类 | `PROCESS-NAME` | 进程名 | Android 上可匹配包名；是否查找进程受 `find-process-mode` 影响 |
| 集合与逻辑类 | `RULE-SET` | 引用一个规则集合 | 见 [rule-providers](/config/rule-providers/) |
| | `AND` / `OR` / `NOT` | 组合多个条件 | 注意括号 |
| | `SUB-RULE` | 条件成立时转入一组子规则 | 子规则写在顶层 `sub-rules` |
| 兜底 | `MATCH` | 所有请求 | 放在最后 |

逻辑规则与子规则的写法（片段，需并入已有配置）：

```yaml
sub-rules:
  tcp-only:
    - DOMAIN-SUFFIX,example.net,DIRECT
    - MATCH,示例出口

rules:
  - AND,((DOMAIN-SUFFIX,example.org),(NETWORK,UDP)),REJECT
  - SUB-RULE,(NETWORK,tcp),tcp-only
  - MATCH,示例出口
```

## no-resolve 的准确含义

带域名的请求走到一条目标 IP 类规则时，内核手里还没有 IP，按上游文档它会触发一次 DNS 解析，再拿结果去比较。`no-resolve` 的作用是：**不为了这一条规则去触发解析**。由此有两个容易说错的地方：

- 它不是“这条规则对域名请求永远无效”。如果更早的规则已经触发过解析，这条规则仍会用已得到的 IP 参与匹配。
- 它不影响目标本来就是 IP 的请求，那类请求照常比较。

## 回归用例表

对照上面的最小示例，逐条写下“应命中哪一行”。这张表是按规则语义推演的，不是运行结果。

| 请求目标 | 应命中 | 原因 |
| --- | --- | --- |
| `ads.example.com` | 第 1 行 | 完整域名规则排在第 3 行的后缀规则之前 |
| `ADS.Example.COM` | 第 1 行 | 匹配时域名转为小写 |
| `img.cdn.example.com` | 第 2 行 | 后缀规则包含子域，且排在更宽的第 3 行之前 |
| `www.example.com` | 第 3 行 | 第 1、2 行不符合，后缀命中 |
| `internal.example.com` | 第 3 行 | 第 4 行的关键字也符合，但第 3 行在前 |
| `internal.example.org` | 第 4 行 | 域名里含关键字 `internal` |
| `notexample.com` | 第 6 行或第 7 行 | 不符合第 3 行的后缀边界；第 5 行带 `no-resolve`，不为它解析；到第 6 行触发解析，结果落在该网段才命中，否则由第 7 行兜底 |
| 直接访问 `192.0.2.10` | 第 5 行 | 目标本身是 IP，不需要解析 |

顺序写反的对照：

| 改动 | 受影响的请求 | 后果 |
| --- | --- | --- |
| 把第 3 行移到第 1 行之前 | `ads.example.com` | 先被后缀规则命中，交给“示例出口”，原本的 `REJECT` 失效 |
| 同上 | `img.cdn.example.com` | 同样被第 3 行截走，原本的直连规则变成永远用不到的行 |
| 把 `MATCH` 移到第一行 | 所有请求 | 全部交给“示例出口”，其余规则都不再生效 |

## 顺序建议

1. 精确、范围小的规则在前：`DOMAIN` 先于 `DOMAIN-SUFFIX`，更长的后缀先于更短的后缀。
2. 域名类规则放在目标 IP 类规则之前；IP 类规则按需加 `no-resolve`，减少只为匹配而做的解析。
3. 范围宽的规则（关键字、`GEOSITE`、`GEOIP`、大的规则集合）靠后。
4. `MATCH` 收尾，只写一条。

## 动手步骤

**图形客户端用户**

1. 先[备份](/course/update-backup/)当前配置。
2. 在客户端提供的配置编辑或[覆写](/config/override/)入口里修改 `rules`，入口位置以客户端文档为准。
3. 照着上面的格式，为自己的规则写一张回归用例表。
4. 用站内的[规则匹配模拟器](/lab/rule-match/)在浏览器里离线推演顺序。它不是内核，结果只用于检查思路。
5. 应用配置后，在客户端或面板的连接列表里核对实际命中的规则。

**独立内核用户**

1. 复制一份 `config.yaml` 作为备份。
2. 修改后用 `-t` 参数只检查配置并退出，例如 `mihomo -t -d <你的配置目录>`（可执行文件名以你下载的为准）。
3. 检查通过后再重启或重载内核，见[作为服务运行](/course/service/)。

## 预期结果

按上游文档与源码，应当看到：配置检查不报规则相关的错误；用例表里的请求逐条命中你写下的那一行。涉及解析的用例（如上表的 `notexample.com`）取决于实际解析结果，只能预先写出“两种可能”。本站没有启动过内核，以上都是推断而非输出；[规则示例模板](/templates/files/rules-demo.yaml)通过了 v1.19.35 的 `-t` 检查，但那只说明规则写法被接受。

## 常见错误

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 加载时报 `proxy [名称] not found` | 策略名在 `proxies`、`proxy-groups` 和内置出站里都找不到 | 核对名称的大小写、空格与全半角 |
| 加载时报 `rule set [名称] not found` | `RULE-SET` 引用了未定义的集合 | 在 `rule-providers` 里补上同名集合 |
| 加载时报 `format invalid` | 这一行缺少策略 | 补全为“类型,内容,策略” |
| 某条规则从不命中 | 被前面更宽的规则截走 | 用回归用例表找出先命中的行，调整顺序 |
| 逻辑规则报错 | 括号不成对或层数不对 | 每个条件一层括号，整体再包一层 |

报错文字取自 v1.19.35 源码中的格式字符串，实际输出还会带上行号与整行内容。更多现象见[规则不生效排查](/troubleshooting/rule-not-matched/)。

## 恢复与回退

- 规则改动只影响分流，不改系统设置。把备份的配置文件换回去并重载，即回到修改前的状态。
- 用覆写方式改的，停用或删除那一段覆写即可。
- 如果改完后大量连接异常，先恢复备份，再用回归用例表一次只改一处地排查。
