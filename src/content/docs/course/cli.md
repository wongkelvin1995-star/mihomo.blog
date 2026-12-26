---
title: "Mihomo 命令行参数：检查配置、指定目录与重载"
h1: "Mihomo 命令行：参数、配置检查与重载"
description: "按 v1.19.35 源码整理 Mihomo 命令行的全部常用参数与对应环境变量，讲清 -v、-t、-d、-f 的典型流程，-t 能证明什么、不能证明什么，HUP 信号重载，以及用 -ext-ctl 与 -secret 覆盖控制端点时的安全注意。"
section: course
keyword: "Mihomo 命令行"
priority: P1
duration: 15
prereqs: ["/download/"]
goals:
  - "记住看版本、检查配置、前台运行、退出这四步"
  - "说得出 -t 通过意味着什么，不意味着什么"
  - "会用 HUP 信号重载配置，并知道覆盖控制端点参数的风险"
verify: source
sources: ["mihomo-src-main", "mihomo-src-path", "wiki-service", "wiki-general"]
checkedAt: 2026-12-24
published: 2026-12-24
updated: 2026-12-24
related: ["/course/service/", "/course/first-run/", "/config/controller/", "/troubleshooting/config-error/", "/lab/yaml-check/"]
quiz:
  - q: "mihomo -t 通过，能说明节点可以正常使用吗？"
    a: "不能。它只说明内核能解析这份配置。节点是否可用、端口是否被占用、规则是否按预期命中，都要另行验证。"
  - q: "-d 和 -f 分别指定什么？"
    a: "-d 指定配置目录，默认是用户主目录下的 .config/mihomo；-f 指定配置文件，默认是配置目录里的 config.yaml。"
  - q: "为什么不建议把 -secret 直接写在命令行里？"
    a: "命令行参数可能被本机其他用户从进程列表里看到，也会留在 shell 历史中。更稳妥的做法是把 secret 写进权限收紧的配置文件。"
---

Mihomo 命令行并不复杂，日常只用得到四五个参数，却是独立内核用户排查问题的基本功。这一课按 v1.19.35 源码整理参数表，带你走一遍“看版本、检查配置、前台运行、退出”的流程，并讲清 `-t` 的界限、怎样重载配置，以及覆盖控制端点时要注意的安全问题。

## 先弄清：命令行在整个体系里的位置

Mihomo 内核本身只有命令行。图形客户端做的事情，本质上是替你准备配置、带着参数启动内核，再通过控制端点与它通信。所以图形客户端用户不必亲手敲这些命令，但读懂它们有助于看懂日志和报错。

## 参数速查

| 参数 | 环境变量 | 作用 |
| --- | --- | --- |
| `-d <目录>` | `CLASH_HOME_DIR` | 指定配置目录 |
| `-f <文件>` | `CLASH_CONFIG_FILE` | 指定配置文件 |
| `-t` | — | 检查配置后退出 |
| `-v` | — | 显示版本 |
| `-m` | — | 设置 geodata 模式 |
| `-ext-ctl <地址>` | `CLASH_OVERRIDE_EXTERNAL_CONTROLLER` | 覆盖配置里的控制端点地址 |
| `-ext-ctl-unix`、`-ext-ctl-pipe`、`-ext-ctl-tls` | 对应的 `CLASH_OVERRIDE_*` | 覆盖 Unix socket、命名管道、TLS 控制端点 |
| `-ext-ui <目录>` | `CLASH_OVERRIDE_EXTERNAL_UI_DIR` | 覆盖面板静态文件目录 |
| `-secret <密钥>` | `CLASH_OVERRIDE_SECRET` | 覆盖 API 密钥 |
| `-config <base64>` | `CLASH_CONFIG_STRING` | 直接传入 Base64 编码的配置 |
| `-age-secret-key` | `CLASH_AGE_SECRET_KEY` | 用于解密配置的 age 密钥 |
| `-post-up`、`-post-down` | `CLASH_POST_UP`、`CLASH_POST_DOWN` | 启动后、退出前执行的脚本 |

几点说明，均来自源码：

- 环境变量是参数的默认值，命令行里写了参数就以命令行为准。变量名以 `CLASH_` 开头是历史沿用，见[旧称说明](/versions/legacy/)。
- 单横线与双横线等价，`-t` 与 `--t` 效果相同，这是 Go 标准库的行为。
- `-d` 与 `-f` 写相对路径时，按当前工作目录解析。
- 不写 `-d` 时使用用户主目录下的 `.config/mihomo`；不写 `-f` 时使用配置目录里的 `config.yaml`。

## 最小示例

```bash
mihomo -v
mihomo -t -d ~/.config/mihomo
mihomo -d ~/.config/mihomo
```

第一行确认你运行的是哪个版本；第二行让内核解析配置目录里的 `config.yaml`，然后退出；第三行真正启动，占住当前终端并持续输出日志，按 `Ctrl+C` 退出。想检查另一份文件而不动正在使用的配置时，加上 `-f`：

```bash
mihomo -t -d ~/.config/mihomo -f ~/.config/mihomo/candidate.yaml
```

## -t 能证明什么，不能证明什么

| 你想确认的事 | `-t` 能否回答 | 说明 |
| --- | --- | --- |
| YAML 能否被解析 | 能 | 语法问题也可以先用[YAML 检查工具](/lab/yaml-check/)排除 |
| 字段和取值内核是否接受 | 能 | 仅就解析阶段而言 |
| 节点是否可用、能否联网 | 不能 | 本站不对任何网络服务的可用性作出表述 |
| 端口是否被占用 | 不能 | 按 `main.go`，`-t` 在启动监听之前就返回 |
| 规则是否按预期命中 | 不能 | 可用[规则匹配模拟](/lab/rule-match/)辅助理解 |
| 检查过程会不会联网 | 未核验 | 见下方说明 |

> **未核验**：配置里有 `http` 类型的集合或用到 GEO 数据时，`-t` 是否会去下载这些资源，本站没有运行验证。在不希望产生网络请求的环境里，请先假定它可能联网。

## Windows 与类 Unix 的写法差异

| 项目 | Linux / macOS | Windows PowerShell |
| --- | --- | --- |
| 运行当前目录的程序 | `./mihomo` | `.\mihomo.exe` |
| 默认配置目录 | `~/.config/mihomo` | `"$env:USERPROFILE\.config\mihomo"` |
| 设置环境变量 | `export CLASH_HOME_DIR=<目录>` | `$env:CLASH_HOME_DIR = "<目录>"` |
| 重载配置 | `kill -HUP <进程号>` | 未核验，稳妥做法是退出后重新启动 |

## 动手步骤

**图形客户端用户**：这一课以阅读为主。客户端已经替你完成了启动，不要另外手动再启动一个内核去占用同样的端口。

**独立内核用户**：

1. 执行 `mihomo -v`，记下版本。
2. 准备一份只监听本机的配置，可以直接用[最小模板](/templates/files/minimal-local.yaml)，放进配置目录并命名为 `config.yaml`。
3. 执行 `mihomo -t -d <目录>`，有报错就按提示修改，直到通过。
4. 执行 `mihomo -d <目录>` 前台运行，观察日志。
5. 改动配置后重载，或按 `Ctrl+C` 退出后重新启动。

重载在类 Unix 系统上通过 HUP 信号完成：

```bash
pgrep -x mihomo          # 查出进程号
kill -HUP <进程号>
```

按源码，进程收到 HUP 后会重新解析配置；解析失败时只记录一条错误，进程不会因此退出。所以重载之后一定要看一眼日志。

## 预期结果

下面是 2026-12-24 在 Windows amd64 上，用校验过 SHA-256 的 v1.19.35 执行 `-v`，以及对[最小模板](/templates/files/minimal-local.yaml)执行 `-t` 的实际输出（路径已替换，日志行省略了时间戳）：

```text
Mihomo Meta v1.19.35 windows amd64 with go1.26.12 Sat Dec 12 09:36:16 UTC 2026
Use tags: with_gvisor

level=info msg="Start initial configuration in progress"
level=info msg="Geodata Loader mode: memconservative"
level=info msg="Geosite Matcher implementation: succinct"
level=info msg="Initial configuration complete, total time: 81ms"
configuration file <配置目录>/config.yaml test is successful
```

- `-t` 通过时退出码为 0。把一份有错误的配置交给它，会先输出 `level=error` 的一行，再打印 `test failed`，退出码为 1，可以据此在脚本里判断。
- 前台运行的部分没有实际执行：按源码，进程应当在收到中断或终止信号后退出。

## 覆盖控制端点与密钥时的安全注意

- **地址只写回环。** `-ext-ctl` 会覆盖配置里的 `external-controller`。写成 `127.0.0.1:9090` 是安全的；写成 `0.0.0.0:9090` 等于把控制接口暴露给局域网。
- **密钥不要进命令行。** `-secret` 的值可能被本机其他用户从进程列表中看到，也会留在 shell 历史里。把 `secret` 写进只有自己可读的配置文件更稳妥。
- **socket 与管道不校验密钥。** 按上游文档，`external-controller-unix` 与 `external-controller-pipe` 不校验 `secret`，安全性完全取决于文件或管道的访问权限。
- **脚本参数要谨慎。** `-post-up` 与 `-post-down` 会执行你给出的命令，只填你自己写的、看得懂的脚本。

控制端点的完整说明见[控制端点一页](/config/controller/)。

## 常见错误

| 现象 | 可能原因 | 处理 |
| --- | --- | --- |
| 提示找不到命令 | 程序不在 `PATH` 里，或 Windows 下没写 `.\` | 写出完整路径 |
| `-t` 通过，运行时却报端口占用 | `-t` 不会启动监听 | 见[端口冲突排查](/troubleshooting/port-conflict/) |
| 改了配置却没生效 | 没有重载，或重载时解析失败 | 查看日志里是否有解析错误 |
| 读到的不是预期的配置 | `-d`、`-f` 写了相对路径，或环境变量里残留了旧值 | 改用绝对路径，并检查 `CLASH_` 开头的环境变量 |
| `-t` 报配置错误 | 字段或语法问题 | 见[配置报错排查](/troubleshooting/config-error/) |

## 恢复与回退

本课的命令都不修改系统设置。回退只需要：按 `Ctrl+C` 结束前台进程；清掉为了练习而设置的环境变量（关闭当前终端窗口即可）；把试验用的 `candidate.yaml` 删除。要让内核常驻运行，请继续学习 [systemd 服务一课](/course/service/)。
