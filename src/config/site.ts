import pkg from '../../package.json';
import { byId, resolveCampaign } from './campaigns';

/**
 * 全站配置中心。
 * 站名 / 域名 / 备案号 / 统计 ID 都只在这里改一次，全站跟着变。
 */

/**
 * 活动窗口从 src/config/campaigns.ts 取（单一真源）。
 * 起止日期、人工开关都在那边改，这里只做引用，避免两处各写一份日期。
 */
const INVITE_CAMPAIGN = byId('workbuddy-invite');
const TEACHER_CAMPAIGN = byId('workbuddy-teacher');

export const SITE = {
  /**
   * 正式域名（含协议，结尾不加斜杠）。
   * 规范域名走 www.mokakit.com；裸 mokakit.com 与 mokakit.cn 仅做 301 跳转、不出内容。
   * mokakit.cn 已备案（京ICP备2026051111号，与 mokakit.com 同主体），DNS 已解析、证书已加 SAN，整站 301 到 www。
   */
  url: 'https://www.mokakit.com',

  /**
   * 备用域名。做 301 跳转用，不参与 canonical / sitemap。
   * 部署时在服务器上把它整站 301 到 SITE.url（www）即可。
   * 裸 mokakit.com（无 www 形态）与 mokakit.cn（同主体备用域名）都列入，
   * 出站链接判断才不会把它们当第三方走 /go/。
   */
  altDomains: ['https://mokakit.com', 'https://mokakit.cn'],

  /** 站点名称（英文品牌）。备案时填的网站名称建议用中文名 */
  name: 'MokaKit',

  /** 中文品牌名。备案填写的「网站名称」用这个 */
  nameCn: '摩卡工具箱',

  /** 首页大标题下方的一句话定位 */
  slogan: 'AI 时代的工具箱，人用顺手，AI 能调',

  /**
   * 首页 meta description，80-120 汉字为宜。
   *
   * ⚠️ 里面的「工具总数」是硬编码的，每批新工具上线后要同步改这里 ——
   * site.ts 同时被客户端打包引用，没法直接 import registry 去动态数（会把一堆工具元数据拖进 bundle）。
   * 改动后请顺跑 `node scripts/changelog-check.mjs` 确认新工具都已登记。
   * 当前工具数 329（截至 2026-12-23，本批 3DPrintMetric 复刻 +23）。
   */
  description:
    '摩卡工具箱（MokaKit）是 AI 时代的在线工具箱：329 个免费工具，涵盖个税社保、房贷契税、车辆购置税、二手房税费、3D 打印计算与校准、STL/3MF 文件处理、单位换算、时区换算、图片处理、文本处理、开发辅助与文档脱敏等，打开即用、本地计算不上传数据；同时通过 MCP 协议供 Claude、Cursor 等 AI 助手直接调用。',

  /** ICP 备案号，备案通过后填入，页脚会自动显示并链接工信部 */
  icp: '京ICP备2026051111号',

  /** 公安备案号（审核通过后填入。页脚会自动显示并链接全国互联网安全管理服务平台核验页） */
  police: '京公网安备11010502062390号',

  /** 站点上线年份，用于页脚版权 */
  since: 2026,

  /**
   * 当前版本号，显示在页脚版权行末尾。
   * ⚠️ 唯一真源是 package.json 的 version —— 这里自动加 `v` 前缀派生出来，
   * 页脚 / 进度工作台都读它。以后发版只改 package.json 一处，不要把版本号写死在页面里。
   */
  version: `v${pkg.version}`,

  /**
   * 是否已正式上线。
   * - false（默认，开发/预览期）：页脚版本号会链接到「进度工作台」(/workbench.html)，方便随时查看进度。
   * - true（正式版上线后）：页脚仅显示版本号文本，不再链接工作台。
   * 正式发布时把本项改为 true 即可。
   */
  launched: true,

  /** 统计与广告开关：拿到 ID 前保持空字符串，相关脚本不会被注入 */
  analytics: {
    /** 百度统计 hm.js 的 ID */
    baiduId: 'c1ce047dfb4bbcfe58cba2418b56332a',
    /** Google Analytics 衡量 ID，形如 G-XXXXXXX */
    gaId: '',
  },
  ads: {
    /** 全局广告开关。变现落地：已开启，但需先填入 adsenseClient 真实发布商 ID 广告才会真正请求 */
    enabled: true,
    /** AdSense 发布商 ID，形如 ca-pub-0000000000000000。留空时即使 enabled=true 也不会渲染广告 */
    adsenseClient: 'ca-pub-0218164655974877',

    /**
     * 版位级开关（2026-11-03 新增）。
     * 全局 enabled 一开，所有 AdSlot 都会请求；有了这张表可以单独关掉某个位置，
     * 不必整站下线。key = <AdSlot slot="..."> 的值。
     * ⚠️ 未登记的版位一律**不投放**（adSlot() 返回 enabled:false），
     * 防止在页面里随手加一个 <AdSlot> 就悄悄上线。
     */
    slots: {
      'home-mid': { enabled: true, format: 'banner' },
      'tool-below': { enabled: true, format: 'banner' },
      // 以下为预留版位，默认关闭；要用时置 true 即可，不用改组件
      'article-bottom': { enabled: false, format: 'rectangle' },
      'list-inline': { enabled: false, format: 'banner' },
    },

    /**
     * 单页广告位密度上限。由 scripts/check-ads.mjs 校验
     * （同一布局/页面内 AdSlot 实例数不得超过此值），超了闸门报警。
     */
    maxPerPage: 2,

    /**
     * 是否在广告位上方显示中文「广告」标识。
     * 《互联网广告管理办法》要求广告可识别；AdSense 自带标签在中文场景不显眼，
     * 显式标注既合规也不违反 AdSense 政策（政策禁止诱导与伪装，不禁止标注）。
     */
    showLabel: true,
  },

  /** 匿名访问量统计：仅聚合计数，不写追踪 Cookie、不记录 IP/设备指纹 */
  counter: {
    /** 总开关。false（默认）：前端零请求零外联，不破隐私承诺也不破构建；
     *  服务器反代跑通后改成 true 重新发布即生效 */
    enabled: true,
    /** 计数接口路径（同源，由 Nginx 反代到本机计数服务 127.0.0.1:18800） */
    apiBase: '/api/count',
  },
  /** 分享功能：原生系统分享面板 + 复制链接兜底 */
  share: {
    enabled: true,
  },
  /** 投稿通道：/submit/ 页用 GitHub Issue 引导。owner/repo 配齐后走 GitHub，否则降级 mailto。 */
  github: {
    owner: 'wangcai-zhao',
    repo: 'mokakit-website',
  },

  /**
   * 对外联系邮箱（站点作者的公开邮箱）。
   * 投稿页 / 开发者页 / 页脚邮箱按钮统一读这里，避免同一地址在多处硬编码。
   */
  email: 'bo.zhao2026@outlook.com',

  /**
   * WorkBuddy 官方邀请（/tips/ 技巧专栏 + WorkBuddy 生态工具页内嵌）。
   * 全站唯一维护点：只改这里的 inviteCode / inviteActive，InviteCta 组件自动跟着变。
   */
  workbuddy: {
    /** 官方邀请活动页，规则以该页为准。域名已迁至 workbuddy.cn（原 codebuddy.cn；WorkBuddy 与 CodeBuddy 同属腾讯） */
    activityUrl: INVITE_CAMPAIGN.activityUrl as string,
    /** 专属邀请码 */
    inviteCode: '7a17nrwwpe',
    /** 规则文案最后核对日期。活动规则会变（如活动期延长、域名迁移），每月复核一次 */
    rulesCheckedAt: INVITE_CAMPAIGN.rulesCheckedAt ?? '',
    /**
     * 活动总开关。活动结束或规则大改时置 false，全站邀请位一键下线，不用删代码。
     * ⚠️ 起止时间也在 src/config/campaigns.ts 维护 —— 到期会由构建期自动下线，
     * 这里的 active 只用于"提前下线/临时关闭"。
     */
    inviteActive: INVITE_CAMPAIGN.active,
    /** 开始日（含），空串表示不限 */
    inviteStartAt: INVITE_CAMPAIGN.startAt ?? '',
    /** 结束日（含），null 表示长期有效 */
    inviteEndAt: INVITE_CAMPAIGN.endAt ?? null,

    /**
     * 教师普惠福利（2026 教师节活动，限在职教师）。
     * 与邀请裂变是两套机制：本活动无邀请码、MokaKit 不因此得积分，纯用户福利；
     * 且需「中国教师」平台实名认证，受众仅限教师。故独立成块、文案通用化、标以官方为准。
     * ⚠️ 日期同样在 src/config/campaigns.ts，到期自动下线。
     */
    teacherBenefit: {
      /** 官方活动页，规则以该页为准（域名 workbuddy.cn，同为腾讯官方） */
      activityUrl: TEACHER_CAMPAIGN.activityUrl as string,
      /** 人工总开关（提前下线用）；到期由时间窗自动判定 */
      active: TEACHER_CAMPAIGN.active,
      /** 开始日（含） */
      startAt: TEACHER_CAMPAIGN.startAt ?? '',
      /** 结束日（含），null 表示长期有效 */
      endAt: TEACHER_CAMPAIGN.endAt ?? null,
      /** 规则文案最后核对日期。教师节活动期短，每月复核一次 */
      rulesCheckedAt: TEACHER_CAMPAIGN.rulesCheckedAt ?? '',
    },
  },

  /**
   * 公众号引流：全站页脚引导关注。
   * 当前用「公众号直接关注二维码」（type: 'follow'，扫码直接进号可关注，转化比搜一搜联合码更顺）。
   * 若想换回微信官方「扫码 + 搜一搜」联合物料，把 qr 换回对应图、hint 改回搜号文案、type 改 'search' 即可，组件不用动。
   * enabled=false 时全站该卡片一键下线，不留空白。
   */
  wechatOfficial: {
    enabled: true,
    /** 二维码图片（public 下的相对路径） */
    qr: '/images/wechat-qr.png',
    /** 公众号名称 */
    name: 'MokaKit 摩卡工具箱',
    /** 卡片引导文案（直接关注码：扫码直接进号可关注，转化比搜一搜联合码更顺） */
    hint: '微信扫一扫，关注「MokaKit 摩卡工具箱」，每天白嫖一个实用工具',
    /** 物料类型：search=扫一扫搜号关注；follow=直接关注码 */
    type: 'follow',
  },
} as const;

/**
 * 派生对象：社交 / 联系入口。
 * GitHub 地址由 github.owner/repo 拼出，邮箱取自 SITE.email，
 * 页脚与导航栏右侧的图标链接都只读这里 —— 改地址只需动 site.ts。
 */
export const SOCIAL = {
  github: `https://github.com/${SITE.github.owner}/${SITE.github.repo}`,
  mailto: `mailto:${SITE.email}`,
  email: SITE.email,
} as const;
/**
 * 派生对象：邀请链接与开关统一从这里取，组件不要直接读 SITE.workbuddy。
 *
 * ⚠️ inviteActive 必须显式断言成 boolean —— SITE 是 as const，
 * `inviteActive: true` 会被推导成字面量类型 `true`，
 * 组件里写 if (!SITE.workbuddy.inviteActive) 会被 TS 判定为「条件恒为 false」而告警。
 */
export const WORKBUDDY = {
  ...SITE.workbuddy,
  inviteActive: SITE.workbuddy.inviteActive as boolean,
  teacherBenefit: {
    ...SITE.workbuddy.teacherBenefit,
    /** 同样需断言 boolean，避免 as const 把 true 推成字面量导致条件恒为真告警 */
    active: SITE.workbuddy.teacherBenefit.active as boolean,
  },
  get inviteUrl() {
    return `${SITE.workbuddy.activityUrl}?inviteCode=${SITE.workbuddy.inviteCode}`;
  },
  /**
   * 构建期判定：邀请活动是否"真的该展示"。
   * 与 inviteActive 的区别：inviteActive 只是人工开关；本字段额外叠加起止时间窗。
   * 组件一律读这个，别直接读 inviteActive，否则到期了还会渲染。
   */
  get inviteLive(): boolean {
    return resolveCampaign(INVITE_CAMPAIGN).live;
  },
  /** 构建期判定：教师普惠是否在有效期内 */
  get teacherLive(): boolean {
    return resolveCampaign(TEACHER_CAMPAIGN).live;
  },
  /** 两个活动的判定详情（含原因），供构建日志与排障使用 */
  get campaignStates() {
    return {
      invite: resolveCampaign(INVITE_CAMPAIGN),
      teacher: resolveCampaign(TEACHER_CAMPAIGN),
    };
  },
} as const;

/**
 * 公众号引流配置派生：enabled 显式断言 boolean（避免 as const 把 true 推成字面量导致条件恒真告警）。
 * 组件只读 WECHAT_OFFICIAL，不直接读 SITE.wechatOfficial。
 */
export const WECHAT_OFFICIAL = {
  ...SITE.wechatOfficial,
  enabled: SITE.wechatOfficial.enabled as boolean,
} as const;

/** 供 JSON-LD 与 og 使用的绝对 URL 拼接 */
export function absUrl(path: string): string {
  const base = SITE.url.replace(/\/$/, '');
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${base}${p}`;
}

/** 广告版位配置形状 */
export interface AdSlotSetting {
  enabled: boolean;
  format: 'banner' | 'rectangle' | 'leaderboard';
}

/**
 * 取某个广告版位的配置。
 * 未在 SITE.ads.slots 里登记的版位一律返回 enabled:false —— 这是刻意的：
 * 版位必须显式登记才会投放，避免"页面上随手加一个 AdSlot 就悄悄上广告"。
 */
export function adSlot(name: string): AdSlotSetting {
  const table = SITE.ads.slots as unknown as Record<string, AdSlotSetting>;
  return table[name] ?? { enabled: false, format: 'banner' };
}
