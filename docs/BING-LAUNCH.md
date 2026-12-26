# Bing 上线与 90 天维护手册

- 制定日期：2026-12-24
- 当前状态：**站点尚未部署，以下操作一项都没有执行。**Bing 验证、站点地图提交、URL 检查与 IndexNow 提交都需要站长的账号与域名权限，只能由站长完成。
- 依据：Bing 网站管理员指南、URL 提交说明与 IndexNow 协议文档（地址见 `data/sources.json`，2026-12-24 确认可访问）。操作界面的具体文字以当时的页面为准。

## 一、上线前检查（部署到正式域名之后立即做）

| # | 检查项 | 怎么查 | 期望 |
| --- | --- | --- | --- |
| 1 | 首页可访问 | 浏览器打开 `https://mihomo.blog/` | 200，显示首页 |
| 2 | 强制 HTTPS | 访问 `http://mihomo.blog/` | 301 到 https |
| 3 | www 跳转 | 访问 `https://www.mihomo.blog/` | 301 到不带 www 的地址（需在 Cloudflare 配置，见 `docs/DEVELOPMENT.md`） |
| 4 | 404 状态 | 访问一个不存在的地址 | 状态码 404，显示站内的 404 页 |
| 5 | robots 与站点地图 | 打开 `/robots.txt`、`/sitemap.xml` | 200；站点地图 58 个地址，全部是 https://mihomo.blog/ 开头 |
| 6 | 响应头 | 开发者工具查看任一页面的响应头 | 有 Content-Security-Policy、X-Content-Type-Options 等；控制台没有被 CSP 拦截的报错 |
| 7 | 预览域名不被索引 | 查看 `*.pages.dev` 地址的响应头 | 有 `X-Robots-Tag: noindex` |
| 8 | 实验室工具 | 在正式域名上各运行一次三个工具 | 正常工作；网络面板里没有站外请求 |
| 9 | 模板下载 | 下载一个模板并比对页面上的 SHA-256 | 一致 |
| 10 | Cloudflare 没有注入脚本 | 查看页面源代码 | 没有 Rocket Loader、邮件混淆等注入的脚本（它们会被 CSP 拦截，应在控制台关闭） |

## 二、Bing 网站管理员工具

1. 登录 Bing Webmaster Tools，添加站点 `https://mihomo.blog/`。
2. 选择一种验证方式（由站长决定并保管凭据）：
   - **XML 文件**：把 Bing 给出的 `BingSiteAuth.xml` 放进 `public/`，重新构建部署；
   - **meta 标签**：把 Bing 给出的 `msvalidate.01` 值加进 `src/layouts/Base.astro` 的 `<head>`；
   - **DNS 记录**：在域名的 DNS 里添加 Bing 给出的 CNAME 记录（不需要改代码）。
   仓库里**没有**预置任何验证文件或 token；不要提交伪造的占位值。
3. 验证通过后，在“站点地图”里提交 `https://mihomo.blog/sitemap.xml`。
4. 用“URL 检查”逐个查看这些核心页面，确认可以抓取、canonical 正确、没有被 noindex：
   `/`、`/download/`、`/clients/`、`/course/`、`/config/`、`/config/rules/`、`/config/dns/`、`/config/tun/`、`/templates/`、`/lab/`、`/troubleshooting/`、`/versions/`。
5. 把检查日期与结果记到下面的周维护表。

## 三、IndexNow

脚本：`scripts/indexnow.mjs`。默认只演练，不发请求。

1. 站长自行生成一个 key（8–128 位的字母、数字或连字符）。
2. 新建文件 `public/<key>.txt`，文件内容就是这个 key 本身，构建并部署。
3. 确认 `https://mihomo.blog/<key>.txt` 直接返回 200，内容与 key 完全一致。
4. 首次提交全部地址：

   ```bash
   npm run build
   INDEXNOW_KEY=<key> node scripts/indexnow.mjs --submit
   ```

   Windows PowerShell 写法：`$env:INDEXNOW_KEY='<key>'; node scripts/indexnow.mjs --submit`
5. 之后每次内容更新并部署完成后再运行一次。脚本对比 `data/indexnow-state.json` 里上次成功提交时的内容哈希，只提交新增、修改与删除的地址，并把 HTTP 状态码追加到 `data/indexnow-log.json`。

注意：

- 返回 200 或 202 只表示“已接收”，**不等于已收录，更不等于排名**。
- 提交前脚本会先请求线上的 key 文件，不是 200 或内容不符就中止。
- 遇到 429 或 5xx 最多重试两次；其他错误不重试，状态文件保持不变，下次运行会重新提交。
- 必须在正式域名部署完成之后运行，不要在预览部署或本地构建后提交。
- 只想把当前内容记为基线而不提交时，用 `node scripts/indexnow.mjs --baseline`。

## 四、90 天计划

### 第 1–14 天：确认能被抓取与收录

- 完成上面的上线前检查、Bing 验证、站点地图提交与核心页的 URL 检查。
- 每 2–3 天看一次“站点地图”与“URL 检查”：已发现、已抓取、已编入索引的地址数量；记录首批被收录的核心页与日期。
- 处理抓取错误：404、重定向链、被 robots 或 noindex 误伤的页面。
- 这一阶段不修改核心页的 title 与 H1。
- 人工补做 `docs/COMPETITOR-RESEARCH.md` 里的 Bing 结果记录。

### 第 15–30 天：看真实查询词

- 在“搜索效果”里导出查询词与落地页：展示、点击、点击率、平均排名。
- 重点看 Mihomo、下载、教程、配置、官网几类意图各自落在了哪个页面。**落地页与规划不一致**（例如“Mihomo 下载”落在了首页）时，先加强内链与页面内的意图表达，不急着改标题。
- 修正读者指出的事实错误，优先处理与安全相关的内容。
- 不每天改动核心页的 H1。

### 第 31–60 天：补内容、调标题

- 针对已经出现、但没有合适页面承接的真实查询词补充内容：真实故障、兼容性、版本变化。每个新页面仍然遵守“一页一个意图”。
- 对“展示多、点击率低”的页面优化 title 与 description，一次只改一类元素；记录修改日期，7 天与 28 天后各比较一次。
- 上游发布新稳定版时：运行 `npm run update-releases`，复核受影响的页面，更新“适用版本”与核验日期，再部署并提交 IndexNow。

### 第 61–90 天：复核与收敛

- 检查是否有两个页面在同一查询词上互相竞争；有则调整内链、收窄其中一页的范围，必要时合并并做 301。
- 全站复核：过期的版本信息、失效的外链（`npm run check-links:external`）、客户端兼容性表、来源登记的核验日期。
- 复核索引覆盖：应收录而未收录的页面逐个用 URL 检查查看原因。
- 看一次真实用户的性能数据（如果已有），与实验室数据对照。
- 不因为单次排名波动重建页面或大改结构。

## 五、周维护表

每周一行。没有数据的格子留空，不要估算。

| 周次 / 日期 | 查询词 | 地域 / 设备 | 展示 | 点击 | 点击率 | 平均排名 | 落地页 | 搜索意图 | 本周修改 | 验证结果（7 天 / 28 天后） |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| | | | | | | | | | | |

## 六、每次发布内容时的固定流程

```bash
npm run update-releases      # 可选：刷新上游发行数据
npm run verify               # 类型检查、lint、测试、模板校验、构建、SEO 与内链检查
npm run check-links:external # 可选：实测站外链接
# 部署到 Cloudflare Pages（见 docs/DEVELOPMENT.md）
node scripts/indexnow.mjs    # 演练，确认变化的地址符合预期
# 确认无误后再加 --submit
```

只在页面内容确实变化时修改该页的 `updated` 日期（Markdown 页的 frontmatter，或 `src/data/site.ts` 里的 `STATIC_PAGES`）。站点地图的 `lastmod` 取自这个日期，不会因为重新构建而变化。
