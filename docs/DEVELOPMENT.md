# 开发与维护说明（mihomo.blog）

> 仓库首页的 `README.md` 面向读者（指南、教程、选项与机场推荐）；本文件面向维护者。

独立的中文学习站：Mihomo 内核下载核验、图形客户端选型、五级课程、配置手册、分层排错，以及三个只在浏览器本地运行的配置工具。

- 生产域名：https://mihomo.blog/
- 本站不是 MetaCubeX 官方网站，也不是软件发布者；不托管安装包，不提供节点或订阅。
- 技术栈：Astro 7（静态输出）+ TypeScript + Content Collections（Markdown），无前端框架，页面脚本只用于必要交互。

## 环境要求

- Node.js 22.23.4 或更高（Astro 7.5.3 的要求；脚本与测试还依赖 Node 内置的类型剥离）。本项目在 Node 26.13.0、npm 11.20.0、Windows 10 上开发与验证。
- 运行 Lighthouse 需要本机装有 Chrome。

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `npm install` | 安装依赖（保留 `package-lock.json`） |
| `npm run dev` | 本地开发，默认 http://localhost:4321 |
| `npm run build` | 构建到 `dist/` |
| `npm run preview` | 预览构建产物 |
| `npm run check` | Astro 与 TypeScript 类型检查 |
| `npm run lint` | ESLint |
| `npm test` | 单元测试（实验室三个工具的核心逻辑） |
| `npm run validate-templates` | 校验 `templates/` 下的 YAML（语法、引用关系、安全规则） |
| `npm run kernel-check -- --kernel <路径>` | 用你自己下载并校验过的内核，对本地演示模板执行 `-t` 配置检查，结果写入 `data/kernel-checks.json`。修改演示模板或上游发版后需要重跑 |
| `npm run check-seo` | 检查 `dist/` 的 title、H1、description、canonical、JSON-LD、站点地图一致性 |
| `npm run check-links` | 检查 `dist/` 的站内链接、锚点、孤立页面与重定向目标 |
| `npm run check-links:external` | 额外实测全部站外链接（联网，只取状态码，不下载文件） |
| `npm run verify` | 依次执行：check → lint → test → validate-templates → build → check-seo → check-links |
| `npm run update-releases` | 从 GitHub 公开接口刷新 `data/releases.json`（只读元数据，不下载二进制） |
| `npm run docs:maps` | 根据实际页面重新生成 `docs/KEYWORD-MAP.md` 与 `docs/COURSE-MAP.md` |
| `npm run docs:readme` | 用课程地图与 `data/providers.json` 更新 `README.md` 里的课程目录、机场对照表与机场资料 |
| `npm run lighthouse -- --base http://localhost:4321` | 对本地预览跑 Lighthouse（需先 `npm run preview`） |
| `npm run og` | 重新生成社交分享图与图标（修改了设计才需要） |
| `npm run indexnow` | IndexNow 演练（不发请求）；提交方法见 `docs/BING-LAUNCH.md` |

发布前请至少运行一次 `npm run verify`。

## 目录结构

```
data/                 发行数据、客户端事实、来源登记、模板校验记录（JSON）
docs/                 维护文档（见下）
public/               原样输出的静态文件：_headers、_redirects、robots.txt、图标与分享图
scripts/              维护脚本
src/content/docs/     全部 Markdown 正文；文件路径即 URL
src/data/site.ts      站点常量、导航、短标签、静态页面登记、课程地图、暂缓页面
src/layouts/          Base（页眉页脚与元信息）、Doc（教程 / 手册 / 工具页）
src/components/       资产表、客户端事实卡、标识
src/lib/              页面清单、SEO 结构化数据、模板加载；yaml-check / rule-match / diff 为工具核心逻辑
src/pages/            首页、各栏目首页、实验室工具、模板库、搜索、站点地图、RSS
templates/            可下载的 YAML 模板与清单（唯一数据源）
tests/                单元测试与 YAML 夹具
```

## 维护文档

| 文件 | 内容 |
| --- | --- |
| `docs/SEO-PLAN.md` | 定位、信息架构、技术 SEO、内容与扩展原则 |
| `docs/KEYWORD-MAP.md` | URL 与主词对应表（脚本生成） |
| `docs/COURSE-MAP.md` | 五级课程表（脚本生成） |
| `docs/COMPETITOR-RESEARCH.md` | 参考站拆解；Bing 结果未能取得的记录与人工补做表 |
| `docs/SOURCE-REGISTER.md` | 核验方法、发现的异常、已核验事实摘要、未测试项 |
| `docs/CONTENT-GUIDE.md` | 写作规范、frontmatter 字段、安全默认值 |
| `docs/CONFIG-VERIFICATION.md` | 模板、示例与工具验证到了什么程度 |
| `docs/BING-LAUNCH.md` | 上线检查、Bing 验证、IndexNow、90 天计划与周维护表 |
| `docs/QA-REPORT.md` | 每项检查的命令、日期、真实结果与未测试项 |

## 内容维护

### 新增或修改一篇正文

1. 在 `src/content/docs/` 下新建或编辑 Markdown，frontmatter 字段见 `docs/CONTENT-GUIDE.md`（由 `src/content.config.ts` 校验，不合规会构建失败）。
2. 新页面要在 `src/data/site.ts` 的 `LABELS` 里加一个短标签；属于课程的再加进 `COURSE`。
3. 引用的来源必须先登记在 `data/sources.json`。
4. 内容实质变化时更新该页的 `updated`；只改错别字不必更新。
5. 运行 `npm run docs:maps` 与 `npm run verify`。

非 Markdown 的页面（首页、栏目首页、工具页）在 `src/pages/` 下，它们的标题、描述与更新日期登记在 `src/data/site.ts` 的 `STATIC_PAGES`。

### 上游发布新版本时

```bash
npm run update-releases
```

- 脚本会校验仓库归属与下载地址前缀；某个项目请求失败时保留上一次快照并标记为过期，首次就失败则只保留发行页链接。
- 稳定版发生变化时，会在 `data/release-changes.json` 追加一条记录（显示在 `/versions/`）。
- 之后需要**人工**复核：`src/data/site.ts` 里的 `kernelStable` 与 `checkedAt`、`data/clients.json` 里各客户端的内置内核、`docs/SOURCE-REGISTER.md`，以及受影响页面的“适用版本”。不要为了显得新而批量修改日期。
- 可选环境变量 `GITHUB_TOKEN` 用于提高接口限额（例如在 CI 里）；脚本不会把它写进任何文件。

### 需要站长提供的信息

| 项目 | 位置 | 说明 |
| --- | --- | --- |
| 纠错联系渠道 | `src/data/site.ts` 的 `contactUrl` 与 `contactLabel` | 未填写时纠错页显示“渠道正在确认中”，不会出现虚构的联系方式 |
| 编辑署名 | `src/data/site.ts` 的 `editor` | 目前为“编辑组”；提供真实署名前不要填写个人履历 |
| Bing 验证凭据、IndexNow key | 见 `docs/BING-LAUNCH.md` | 仓库里没有预置任何 token |

## 部署到 Cloudflare Pages

**本仓库尚未部署到任何环境。**以下是上线时需要人工完成的步骤。

### 构建设置

| 设置 | 值 |
| --- | --- |
| 框架预设 | Astro |
| 构建命令 | `npm run build` |
| 输出目录 | `dist` |
| Node 版本 | 环境变量 `NODE_VERSION` 设为 `26.13.0`（本地验证过的版本；最低 `22.23.4`） |
| 其他环境变量 | 不需要。不要把任何密钥写进仓库 |

`public/og.png` 等图片已随仓库提交，构建时不会重新生成，因此构建环境不需要中文字体。

### 域名与跳转

1. 在 Pages 项目里绑定自定义域名 `mihomo.blog`。
2. HTTPS：在 Cloudflare 的 SSL/TLS 设置里开启“始终使用 HTTPS”。
3. `www.mihomo.blog` → `mihomo.blog` 的 301：`_redirects` 不能做跨域名跳转，需要在 Cloudflare 的“重定向规则”（或“批量重定向”）里添加一条，把 `www.mihomo.blog/*` 永久重定向到 `https://mihomo.blog/$1`，并为 `www` 添加 DNS 记录。
4. 路径级重定向已写在 `public/_redirects`（`/blog/` → `/course/` 等）。

### 响应头与安全

`public/_headers` 为全站设置了内容安全策略等响应头：

- `script-src 'self'`：只允许加载本站脚本。构建已配置为不输出内联脚本（`scripts/check-seo.mjs` 会检查）。
- `connect-src 'self'`：页面不能向其他站点发起请求——这是实验室工具“不上传”承诺的技术保证。
- `style-src 'self' 'unsafe-inline'`：代码高亮使用行内样式，因此保留了行内样式许可。
- `*.pages.dev` 预览域名返回 `X-Robots-Tag: noindex`，避免与正式域名竞争收录。

请在 Cloudflare 控制台**关闭**会向页面注入脚本的功能（Rocket Loader、邮件地址混淆、自动注入的 Web Analytics 等），否则它们会被 CSP 拦截并在控制台报错。如确需接入统计，须同时修改 `_headers` 的 CSP 与 `/privacy/` 页面的说明。

### 404

构建会生成 `dist/404.html`，Cloudflare Pages 对不存在的路径返回它并使用 404 状态码。上线后请实际访问一个不存在的地址确认状态码。

### 上线后

按 `docs/BING-LAUNCH.md` 完成上线检查、Bing 站点验证、站点地图提交与 IndexNow。

## 机场资料（推广内容）

- 页面：`/subscription/` 与首页课程之后的版块；数据：`data/providers.json`。
- 改价格、优惠码或链接时直接编辑该文件，运行 `npm run docs:readme` 同步仓库首页的 `README.md`，并更新对应的 `ownerCheckedAt` 与 `src/data/site.ts` 里该页的 `updated`。
- 推广链接必须带 `rel="sponsored nofollow noopener"`（`npm run check-links` 会检查）。没有测试过的内容不要写成测试结论。

## 设计

Emerald Terminal：页眉、首屏与页脚为深青色（`#0B1820` / `#12313C`），主绿 `#10B981`，辅青 `#5EEAD4`，阅读区默认浅色（`#F1F5F9`），可切换深色。只使用系统字体，没有外部字体与图片请求。背景是装饰性的心电波形（`src/lib/ecg.ts`，Canvas 2D，无依赖）：首屏为完整动画，其余区域是固定在底层的低透明度版本；切到后台会暂停，系统设置了“减少动态效果”时只画一帧静态波形。它不代表任何测速或服务器状态。主题偏好保存在浏览器的 `localStorage`（键名 `theme`），这是全站唯一写入浏览器存储的数据。

## 许可与素材

- 本仓库没有使用任何上游项目或其他网站的截图、图标与标识；站点标识与示意图均为代码绘制。
- 正文不转载上游文档段落，只引用字段名、取值与事实，并在页面底部列出来源。
- 依赖的开源包及其许可证见 `package-lock.json`。
