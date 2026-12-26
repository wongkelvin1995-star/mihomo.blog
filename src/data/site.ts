/** 站点级常量、导航与课程地图。所有站内路径均以斜杠开头并以斜杠结尾。 */

export const SITE = {
  name: 'Mihomo 中文学习指南',
  shortName: 'Mihomo 指南',
  url: 'https://mihomo.blog',
  lang: 'zh-CN',
  description:
    '从 Mihomo 内核与客户端选型开始，学习 Windows、macOS、Linux、Android 安装，掌握 YAML 配置、DNS、TUN、规则分流、代理组及故障排查，查看上游下载与版本说明。',
  /** 编辑身份：站长未提供个人署名前，统一标注为编辑组 */
  editor: 'Mihomo 中文学习指南编辑组',
  disclaimer: '独立中文学习站，非 MetaCubeX 官方网站，也不是软件发布者。',
  /** 本轮内容核验所对应的稳定版内核 */
  kernelStable: 'v1.19.35',
  checkedAt: '2026-12-24',
  /**
   * 纠错联系渠道：由站长提供真实可用的地址后填写（例如 'mailto:...' 或代码仓库 Issues 地址）。
   * 留空时纠错页会如实显示“渠道待公布”，不会展示虚构的联系方式。
   */
  contactUrl: '',
  contactLabel: '',
} as const;

/** 导航与侧栏使用的短标签；未登记的页面回退到它的 H1。 */
export const LABELS: Record<string, string> = {
  '/': '首页',
  '/download/': '下载中心总览',
  '/download/windows/': 'Windows 内核',
  '/download/macos/': 'macOS 内核',
  '/download/linux/': 'Linux 内核',
  '/download/android/': 'Android 选型',
  '/download/openwrt/': 'OpenWrt（选修）',
  '/official-links/': '上游官方入口',
  '/versions/': '版本记录',
  '/versions/legacy/': 'Clash Meta 旧称与迁移',
  '/clients/': '客户端总览',
  '/clients/clash-verge-rev/': 'Clash Verge Rev',
  '/clients/clash-party/': 'Clash Party',
  '/clients/cmfa/': 'CMFA（Android）',
  '/clients/dashboard/': 'Web 控制面板',
  '/clients/compatibility/': '客户端兼容性对比',
  '/course/': '课程路线',
  '/course/what-is-mihomo/': 'Mihomo 是什么',
  '/course/first-run/': '首次运行',
  '/course/cli/': '命令行',
  '/course/service/': 'systemd 服务',
  '/course/client-config/': '导入配置与凭据保护',
  '/course/update-backup/': '更新、备份与回退',
  '/config/': '配置字段地图',
  '/config/yaml/': 'YAML 基础',
  '/config/general/': '全局配置',
  '/config/inbounds/': '入站端口',
  '/config/outbounds/': '出站代理',
  '/config/proxy-providers/': 'proxy-providers',
  '/config/proxy-groups/': '代理组',
  '/config/rules/': '规则',
  '/config/rule-providers/': 'rule-providers',
  '/config/geodata/': 'GeoIP / GeoSite',
  '/config/dns/': 'DNS 配置',
  '/config/dns/fake-ip/': 'fake-ip',
  '/config/dns/policy/': 'nameserver-policy',
  '/config/tun/': 'TUN',
  '/config/sniffer/': '域名嗅探',
  '/config/override/': '覆写',
  '/config/controller/': 'external-controller',
  '/templates/': '配置模板库',
  '/lab/': '实验室总览',
  '/lab/yaml-check/': 'YAML 语法检查',
  '/lab/rule-match/': '规则匹配模拟',
  '/lab/config-diff/': '配置差异对比',
  '/troubleshooting/': '排错总览',
  '/troubleshooting/config-error/': '配置报错',
  '/troubleshooting/no-network/': '无法联网',
  '/troubleshooting/dns/': 'DNS 故障',
  '/troubleshooting/rule-not-matched/': '规则不生效',
  '/troubleshooting/tun/': 'TUN 无法启动',
  '/troubleshooting/port-conflict/': '端口占用',
  '/troubleshooting/subscription-update/': '订阅更新失败',
  '/subscription/': '机场推荐（推广）',
  '/about/': '关于本站',
  '/sources/': '来源与核验',
  '/privacy/': '隐私',
  '/contact/': '纠错',
};

export interface NavItem {
  label: string;
  href: string;
}

export const NAV: NavItem[] = [
  { label: '首页', href: '/' },
  { label: '下载中心', href: '/download/' },
  { label: '客户端', href: '/clients/' },
  { label: '机场推荐', href: '/subscription/' },
  { label: '入门课程', href: '/course/' },
  { label: '配置手册', href: '/config/' },
  { label: '配置实验室', href: '/lab/' },
  { label: '排错', href: '/troubleshooting/' },
  { label: '版本记录', href: '/versions/' },
];

export const FOOTER_LINKS: NavItem[] = [
  { label: '关于本站', href: '/about/' },
  { label: '来源与核验', href: '/sources/' },
  { label: '隐私', href: '/privacy/' },
  { label: '纠错', href: '/contact/' },
  { label: '上游入口', href: '/official-links/' },
  { label: '配置模板', href: '/templates/' },
  { label: '机场推荐（推广）', href: '/subscription/' },
  { label: '站内搜索', href: '/search/' },
  { label: '站点地图', href: '/sitemap.xml' },
  { label: 'RSS', href: '/rss.xml' },
];

export type SectionKey =
  | 'download'
  | 'clients'
  | 'course'
  | 'config'
  | 'troubleshooting'
  | 'versions'
  | 'lab'
  | 'templates'
  | 'providers'
  | 'support';

export const SECTIONS: Record<SectionKey, { label: string; href: string; blurb: string }> = {
  download: { label: '下载中心', href: '/download/', blurb: '内核发行包与平台选择' },
  clients: { label: '客户端', href: '/clients/', blurb: '图形客户端与 Web 面板' },
  course: { label: '入门课程', href: '/course/', blurb: '五级学习路线' },
  config: { label: '配置手册', href: '/config/', blurb: 'config.yaml 字段地图' },
  troubleshooting: { label: '排错', href: '/troubleshooting/', blurb: '按阶段定位问题' },
  versions: { label: '版本记录', href: '/versions/', blurb: '稳定版、Alpha 与历史名称' },
  lab: { label: '配置实验室', href: '/lab/', blurb: '浏览器本地工具' },
  templates: { label: '配置模板', href: '/templates/', blurb: '可下载的学习用 YAML' },
  providers: { label: '机场推荐', href: '/subscription/', blurb: '第三方订阅服务对照（含推广链接）' },
  support: { label: '关于与政策', href: '/about/', blurb: '独立身份、来源与隐私' },
};

/**
 * 非 Markdown 页面（.astro）的登记表，用于侧栏、课程地图、站内搜索与站点地图。
 * updated 只在页面实质内容变化时修改。
 */
export interface StaticPage {
  path: string;
  title: string;
  h1: string;
  description: string;
  section: SectionKey | 'home';
  keyword: string;
  priority: 'P0' | 'P1' | 'P2' | 'support';
  updated: string;
  duration?: number;
}

export const STATIC_PAGES: StaticPage[] = [
  {
    path: '/',
    title: 'Mihomo 下载与配置教程｜Clash Meta 内核中文指南',
    h1: 'Mihomo 下载、配置与完整使用教程',
    description: SITE.description,
    section: 'home',
    keyword: 'Mihomo',
    priority: 'P0',
    updated: '2026-12-26',
  },
  {
    path: '/download/',
    title: 'Mihomo 下载中心：内核发行包与版本选择',
    h1: 'Mihomo 内核下载中心与发行版本选择',
    description:
      '按系统、架构与文件类型筛选 Mihomo v1.19.35 稳定版的全部上游发行资产，逐个给出 GitHub 原始链接、大小与 SHA-256，并说明稳定版与 Alpha 的区别。',
    section: 'download',
    keyword: 'Mihomo 下载',
    priority: 'P0',
    updated: '2026-12-24',
    duration: 10,
  },
  {
    path: '/clients/',
    title: 'Mihomo 客户端怎么选：按平台对照图形客户端',
    h1: 'Mihomo 客户端：按平台选择图形客户端',
    description:
      '把 Mihomo 内核、图形客户端和 Web 控制面板分开讲清楚，按 Windows、macOS、Linux、Android 对照 Clash Verge Rev、Clash Party、CMFA 的已核验版本与适用人群。',
    section: 'clients',
    keyword: 'Mihomo 客户端',
    priority: 'P0',
    updated: '2026-12-24',
    duration: 8,
  },
  {
    path: '/course/',
    title: 'Mihomo 教程：五级课程路线与全部课时',
    h1: 'Mihomo 教程：五级课程路线',
    description:
      '从“Mihomo 是什么”到规则、DNS、TUN 与日常维护的五级课程表，每一课标明先修要求、预计时间、动手步骤与恢复方法，可按图形客户端或独立内核两条路线学习。',
    section: 'course',
    keyword: 'Mihomo 教程',
    priority: 'P0',
    updated: '2026-12-26',
  },
  {
    path: '/config/',
    title: 'Mihomo 配置手册：config.yaml 字段地图',
    h1: 'Mihomo 配置：从 config.yaml 到完整字段地图',
    description:
      '一张图看懂 config.yaml 的顶层结构：全局字段、入站端口、出站与集合、代理组、规则、DNS、TUN 与嗅探各管什么，默认值是多少，以及应该按什么顺序阅读。',
    section: 'config',
    keyword: 'Mihomo 配置',
    priority: 'P0',
    updated: '2026-12-24',
    duration: 12,
  },
  {
    path: '/versions/',
    title: 'Mihomo 最新版本：稳定版、Alpha 与变更记录',
    h1: 'Mihomo 版本记录：稳定版、Alpha 与兼容性',
    description:
      '记录已核验的 Mihomo 稳定版序列与发布日期、Alpha 滚动预发布的快照信息，以及主流图形客户端当前内置的内核版本，说明升级前应该核对什么。',
    section: 'versions',
    keyword: 'Mihomo 最新版本',
    priority: 'P0',
    updated: '2026-12-24',
  },
  {
    path: '/templates/',
    title: 'Mihomo 配置模板：可下载的学习用 YAML 示例',
    h1: 'Mihomo 配置模板库',
    description:
      '七份标明版本、用途与验证程度的 Mihomo 学习模板：最小配置、代理组、规则、DNS、规则集合、TUN 说明与覆写备份，默认只监听本机，不含任何真实节点或密钥。',
    section: 'templates',
    keyword: 'Mihomo 配置模板',
    priority: 'P0',
    updated: '2026-12-24',
  },
  {
    path: '/lab/',
    title: 'Mihomo 配置工具：浏览器本地实验室',
    h1: 'Mihomo 配置实验室',
    description:
      '三个只在浏览器本地运行的小工具：YAML 语法检查、规则匹配模拟与配置差异对比。不上传、不保存、不发起外部请求，并说明每个工具能证明什么、不能证明什么。',
    section: 'lab',
    keyword: 'Mihomo 配置工具',
    priority: 'P0',
    updated: '2026-12-24',
    duration: 20,
  },
  {
    path: '/lab/yaml-check/',
    title: 'Mihomo YAML 校验：本地语法检查工具',
    h1: 'Mihomo YAML 本地语法检查',
    description:
      '把配置粘贴进来，在浏览器本地检查 YAML 语法，给出出错的行列、重复键与常见字段提示。语法通过不代表内核接受，也不代表能联网，页面内说明了界限。',
    section: 'lab',
    keyword: 'Mihomo YAML 校验',
    priority: 'P1',
    updated: '2026-12-24',
  },
  {
    path: '/lab/rule-match/',
    title: 'Mihomo 规则匹配模拟：看哪一条先命中',
    h1: 'Mihomo 规则匹配模拟器',
    description:
      '输入一组规则和一个域名，按自上而下的顺序模拟 DOMAIN、DOMAIN-SUFFIX、DOMAIN-KEYWORD 与 MATCH 的命中结果，并明确标出不模拟的规则类型与真实内核的差别。',
    section: 'lab',
    keyword: 'Mihomo 规则匹配',
    priority: 'P1',
    updated: '2026-12-24',
  },
  {
    path: '/lab/config-diff/',
    title: 'Mihomo 配置对比：本地逐行差异查看',
    h1: 'Mihomo 配置差异对比',
    description:
      '把两份配置文本贴进左右两栏，在浏览器本地逐行比较增删改，并提示哪些顶层字段发生了变化。内容不上传、不保存、不进入网址，建议先脱敏再粘贴。',
    section: 'lab',
    keyword: 'Mihomo 配置对比',
    priority: 'P1',
    updated: '2026-12-24',
  },
  {
    path: '/subscription/',
    title: 'Mihomo 机场推荐：20 家价格、优惠码与退款规则',
    h1: 'Mihomo 机场推荐：20 家套餐与规则对照',
    description:
      '整理 20 家可导入 Clash 类客户端的机场：月付起步价、每月流量、线路类型、优惠码适用范围、退款与付款方式，附逐家介绍和官网链接。页面含推广链接，未做测速，顺序不是排名。',
    section: 'providers',
    keyword: 'Mihomo 机场',
    priority: 'P2',
    updated: '2026-12-26',
  },
  {
    path: '/sources/',
    title: '来源与核验：本站引用的上游资料清单',
    h1: '来源与核验记录',
    description:
      '列出本站每一条技术事实所依据的上游发行页、源码文件与文档页面，标明对应版本或提交、核验日期与核验程度，并说明图片来源、测试范围和更正政策。',
    section: 'support',
    keyword: '来源与核验',
    priority: 'support',
    updated: '2026-12-24',
  },
];

/** 五级课程地图。path 既可以是 Markdown 页面，也可以是上面的静态页面。 */
export interface CourseLevel {
  id: 'L1' | 'L2' | 'L3' | 'L4' | 'L5';
  name: string;
  summary: string;
  lessons: string[];
  electives?: string[];
}

export const COURSE: CourseLevel[] = [
  {
    id: 'L1',
    name: '概念入门',
    summary: '分清内核、客户端、面板与配置，知道流量是怎么被接管和分流的。',
    lessons: ['/course/what-is-mihomo/', '/clients/', '/course/first-run/'],
  },
  {
    id: 'L2',
    name: '下载与安装',
    summary: '核对发行渠道与架构，装好图形客户端或独立内核，并学会确认版本。',
    lessons: [
      '/download/',
      '/download/windows/',
      '/download/macos/',
      '/download/linux/',
      '/download/android/',
      '/clients/clash-verge-rev/',
      '/clients/clash-party/',
      '/clients/cmfa/',
      '/course/cli/',
      '/course/service/',
    ],
    electives: ['/download/openwrt/'],
  },
  {
    id: 'L3',
    name: 'YAML 与配置基础',
    summary: '读懂 config.yaml 的结构，写出只监听本机的最小配置。',
    lessons: [
      '/config/yaml/',
      '/config/',
      '/config/general/',
      '/config/inbounds/',
      '/config/outbounds/',
      '/config/proxy-providers/',
      '/config/proxy-groups/',
      '/course/client-config/',
    ],
  },
  {
    id: 'L4',
    name: '规则、DNS 与 TUN',
    summary: '掌握规则顺序、规则集合、解析路径和虚拟网卡，以及每一步怎么回退。',
    lessons: [
      '/config/rules/',
      '/config/rule-providers/',
      '/config/geodata/',
      '/config/dns/',
      '/config/dns/fake-ip/',
      '/config/dns/policy/',
      '/config/tun/',
      '/config/sniffer/',
    ],
  },
  {
    id: 'L5',
    name: '维护与进阶',
    summary: '让改动经得起订阅更新和内核升级，安全地使用控制端点，并完成结业实验。',
    lessons: [
      '/config/override/',
      '/course/update-backup/',
      '/config/controller/',
      '/clients/dashboard/',
      '/clients/compatibility/',
      '/troubleshooting/',
      '/lab/',
    ],
  },
];

/** 课程主线的线性顺序（不含选修） */
export const COURSE_SEQUENCE: string[] = COURSE.flatMap((l) => l.lessons);

export function courseLevelOf(path: string): CourseLevel | undefined {
  return COURSE.find((l) => l.lessons.includes(path) || l.electives?.includes(path));
}

/** 规划中但尚未发布的页面：不生成 URL，不进站点地图 */
export const PLANNED: { path: string; keyword: string; reason: string }[] = [
  { path: '/config/api/', keyword: 'Mihomo API', reason: 'P2：需在受控环境逐个验证只读端点后再发布' },
  { path: '/config/advanced/', keyword: 'Mihomo 高级配置', reason: 'P2：等 IPv6、监听等进阶专题各自成文后再建索引' },
  { path: '/blog/', keyword: 'Mihomo 技术文章', reason: '当前会与课程目录重复，已并入 /course/，等有独立专题文章后再启用' },
];
