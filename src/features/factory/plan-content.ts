import type { FactoryMembershipPlan, FactoryPlanContent, FactoryPlanMatrixRow } from "@/entities/plan";

/** Plans in the order factories see them. */
export const FACTORY_PLAN_ORDER: FactoryMembershipPlan[] = ["basic", "premium", "vip", "strategic"];

/** Limits of this size or more mean unlimited (the backend's highest limit). */
export const UNLIMITED_LIMIT = 1000;

/** The plan numbers admins set (Admin > Pricing Config) that the built-in text quotes. */
export type FactoryPlanNumbers = {
  /** Basic listing's yearly fee in US dollars once the free places are taken (default 300). */
  basicUsd?: number;
  /** Approved factories that get the Basic listing free (default 500). */
  freeSlots?: number;
  /** Products and video seeks each plan allows; 1000 or more means unlimited. */
  limits?: Partial<Record<FactoryMembershipPlan, { products?: number; videos?: number }>>;
};

const ordinal = (n: number) => {
  const tens = n % 100;
  const suffix = tens >= 11 && tens <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
  return `${n.toLocaleString("en-US")}${suffix}`;
};

/**
 * The built-in plan text, shown until an admin saves their own (Admin > Pricing Config > Plan text).
 * `renewal` is the Basic plan's yearly fee in yuan at today's rate, when the rates are loaded. Product
 * counts follow the plan limits; video counts follow them once an admin sets a video limit.
 */
export function defaultFactoryPlanContent(renewal?: string, numbers: FactoryPlanNumbers = {}): FactoryPlanContent {
  const basicUsd = numbers.basicUsd ?? 300;
  const freeSlots = numbers.freeSlots ?? 500;
  const usd = `$${basicUsd.toLocaleString("en-US")}`;
  const count = (plan: FactoryMembershipPlan, kind: "products" | "videos", builtIn: number) => {
    const limit = numbers.limits?.[plan]?.[kind];
    if (limit === undefined) return builtIn;
    // Videos were never capped before admins could set a cap: keep the advertised number until they do
    if (kind === "videos" && limit >= UNLIMITED_LIMIT) return builtIn;
    return limit;
  };
  const amount = (n: number) => (n >= UNLIMITED_LIMIT ? "Unlimited" : String(n));
  const cn = (a: string) => (a === "Unlimited" ? "无限" : a);
  const basicVideos = amount(count("basic", "videos", 3));
  const basicProducts = amount(count("basic", "products", 3));
  const premiumVideos = amount(count("premium", "videos", 20));
  const premiumProducts = amount(count("premium", "products", 20));
  const vipVideos = amount(count("vip", "videos", UNLIMITED_LIMIT));
  const vipProducts = amount(count("vip", "products", UNLIMITED_LIMIT));
  const strategicVideos = amount(count("strategic", "videos", UNLIMITED_LIMIT));
  const strategicProducts = amount(count("strategic", "products", UNLIMITED_LIMIT));
  const cell = (a: string, noun: string) => (a === "Unlimited" ? "Unlimited" : `${a} ${noun}`);
  /** "Unlimited Videos & Products", or the plan's caps once an admin sets them. */
  const listings = (videos: string, products: string) =>
    videos === "Unlimited" && products === "Unlimited"
      ? "Unlimited Videos & Products (无限视频与产品)"
      : `${videos} Videos & ${products} Products (${videos === "Unlimited" ? "无限视频" : `${videos} 支视频`}与${
          products === "Unlimited" ? "无限产品" : ` ${products} 款产品`})`;
  const basicFree = freeSlots > 0;
  return {
    heading: "全球企业会员方案 • Global Enterprise Membership Plans",
    intro:
      "Connect Factory Owners and Management directly with International Buyers, Importers, and Decision-Makers. Remove unnecessary middlemen and close deals directly.",
    plans: {
      basic: {
        title: "BASIC LISTING",
        titleCn: basicFree ? "免费版" : "基础版",
        badge: basicFree ? "Free Starter" : "Starter",
        period: basicFree ? `Year 1 (First ${freeSlots.toLocaleString("en-US")})` : "/ Year (年费)",
        priceDetail: basicFree
          ? renewal
            ? `Then ${renewal}/yr (≈ USD ${basicUsd.toLocaleString("en-US")}/yr, from the ${ordinal(freeSlots + 1)} factory)`
            : `Then ${usd}/yr (${usd}/yr from ${ordinal(freeSlots + 1)})`
          : `Yearly listing fee (≈ USD ${basicUsd.toLocaleString("en-US")}/yr)`,
        priceDetailCn: basicFree
          ? `前 ${freeSlots} 家首年免费，次年起 ${renewal ?? usd}/年`
          : `年费 ${renewal ?? usd}/年`,
        features: [
          "Company Listing on Website (网站展示)",
          `${basicVideos} Video Listings (${cn(basicVideos)} 支视频上传)`,
          `${basicProducts} Product Listings (${cn(basicProducts)} 款产品展示)`,
          "Basic Profile Page (企业基础页面)",
          "Company Logo Display (Logo 展示)",
          "Embedded Link CTA Only (仅嵌入链接)",
          "Standard Public Display",
        ],
        notIncluded: [
          "Factory Verification Badge",
          "Public Phone / WhatsApp / Email",
          "Direct Buyer Enquiries",
          "Social Media Promotion",
          "Buyer RFQ Access",
        ],
      },
      premium: {
        title: "PREMIUM",
        titleCn: "商务版",
        badge: "Verified Supplier",
        period: "/ Year (年费)",
        priceDetail: "Direct Lead Matchmaking & RFQ Access",
        priceDetailCn: "包含工厂认证与买家直接询盘",
        features: [
          "Factory Verification Badge (工厂认证标识)",
          `${premiumVideos} Video Listings (${cn(premiumVideos)} 支视频上传)`,
          `${premiumProducts} Product Listings (${cn(premiumProducts)} 款产品展示)`,
          "Standard Profile Page (专属标准页面)",
          "Public Phone, Email & WhatsApp/WeChat",
          "Direct Buyer Enquiries (买家直接询盘)",
          "Call-to-Action Contact Buttons",
          "Monthly Social Media Promotion (月度推广)",
          "Access to Buyer RFQs (买家采购需求)",
          "Limited Buyer Lead Matching (买家匹配)",
        ],
        notIncluded: ["Introduction to Purchasing Managers", "Dedicated Account Manager", "Trade Mission Invitations"],
      },
      vip: {
        title: "VIP GLOBAL PARTNER",
        titleCn: "全球 VIP 版",
        badge: "Most Popular • 全球热选",
        period: "/ Year (年费)",
        priceDetail: "Full Direct Decision-Maker Access",
        priceDetailCn: "无限展示 + 专属客户经理 + 商务考察",
        features: [
          "VIP Verified Badge (VIP 认证标识)",
          listings(vipVideos, vipProducts),
          "Premium Profile Page (高级企业专属页面)",
          "Homepage Featured Exposure (首页重点展示)",
          "Weekly Social Media Promotion (每周社媒推广)",
          "Full Buyer Lead Matching (买家匹配服务)",
          "Direct Purchasing Manager Introductions (对接采购经理)",
          "Dedicated Account Manager (专属客户经理)",
          "Quarterly Business Consultation (每季度商务咨询)",
          "International Business Matching (国际商务配对)",
          "Trade Mission Invitations (商务考察邀请)",
        ],
        notIncluded: ["Strategic Partnership Status"],
      },
      strategic: {
        title: "STRATEGIC GLOBAL VIP",
        titleCn: "战略全球 VIP 版",
        badge: "Enterprise Exclusive • 顶级战略",
        period: "/ Year (年费)",
        priceDetail: "Direct High-Level Network",
        priceDetailCn: "海外采购企业直接对接 + 行业独家推荐",
        features: [
          "Strategic Verified Badge (战略最高认证)",
          strategicVideos === "Unlimited" && strategicProducts === "Unlimited"
            ? "Unlimited Listings with Priority Placement"
            : `${strategicVideos} Videos & ${strategicProducts} Products with Priority Placement`,
          "Top Priority Homepage Exposure (首页顶级展示)",
          "Dedicated Marketing Campaigns (专属营销活动)",
          "Priority Direct Access to Foreign Buyers (对接海外采购企业)",
          "Senior Account Manager (高级专属维护)",
          "Unlimited Business Consultation (无限次商务咨询)",
          "Government & Institutional Project Access (政府及机构项目机会)",
          "Strategic Partnership Status (战略合作伙伴身份)",
          "Exclusive Industry Positioning (行业独家推荐)",
          "Customized Global Expansion Support (全球市场拓展支持)",
        ],
        notIncluded: [],
      },
    },
    matrix: [
      {
        category: "Display & Branding (展示与品牌)",
        items: [
          {
            name: "Company Listing on Website (网站企业展示)",
            basic: "Yes",
            premium: "Yes",
            vip: "Yes",
            strategic: "Yes",
          },
          {
            name: "Factory Verification Badge (工厂认证标识)",
            basic: "No",
            premium: "Yes",
            vip: "VIP Verified",
            strategic: "Strategic Verified",
          },
          {
            name: "Maximum Video Listings (视频上传数量)",
            basic: basicVideos === "Unlimited" ? "Unlimited" : `${basicVideos} Videos`,
            premium: premiumVideos === "Unlimited" ? "Unlimited" : `${premiumVideos} Videos`,
            vip: cell(vipVideos, "Videos"),
            strategic: cell(strategicVideos, "Videos"),
          },
          {
            name: "Maximum Product Listings (产品展示数量)",
            basic: basicProducts === "Unlimited" ? "Unlimited" : `${basicProducts} Products`,
            premium: premiumProducts === "Unlimited" ? "Unlimited" : `${premiumProducts} Products`,
            vip: cell(vipProducts, "Products"),
            strategic: cell(strategicProducts, "Products"),
          },
          {
            name: "Company Profile Page (企业专属页面)",
            basic: "Basic",
            premium: "Standard",
            vip: "Premium",
            strategic: "Executive Premium",
          },
          {
            name: "Company Logo Display (企业 Logo 展示)",
            basic: "Yes",
            premium: "Yes",
            vip: "Yes",
            strategic: "Priority Placement",
          },
          {
            name: "Public Company Name Display (企业名称公开展示)",
            basic: "Yes",
            premium: "Yes",
            vip: "Yes",
            strategic: "Yes",
          },
          {
            name: "Public Phone Number Display (企业电话公开展示)",
            basic: "No",
            premium: "Yes",
            vip: "Yes",
            strategic: "Yes",
          },
          {
            name: "Public Email Display (企业邮箱公开展示)",
            basic: "No",
            premium: "Yes",
            vip: "Yes",
            strategic: "Yes",
          },
          {
            name: "WhatsApp / WeChat Display (微信/WhatsApp 展示)",
            basic: "No",
            premium: "Yes",
            vip: "Yes",
            strategic: "Yes",
          },
          {
            name: "Call-To-Action Buttons (联系按钮)",
            basic: "Embedded Link Only",
            premium: "Yes",
            vip: "Yes",
            strategic: "Priority",
          },
          {
            name: "Homepage Exposure (首页展示)",
            basic: "No",
            premium: "No",
            vip: "Featured",
            strategic: "Top Priority",
          },
          {
            name: "Priority Search Ranking (优先搜索排名)",
            basic: "No",
            premium: "Standard",
            vip: "High",
            strategic: "Top Priority",
          },
        ],
      },
      {
        category: "Buyer Leads & Sourcing (买家与采购对接)",
        items: [
          {
            name: "Direct Buyer Enquiries (买家直接询盘)",
            basic: "No",
            premium: "Yes",
            vip: "Yes",
            strategic: "Priority",
          },
          {
            name: "Buyer Lead Matching (买家匹配服务)",
            basic: "No",
            premium: "Limited",
            vip: "Yes",
            strategic: "Priority",
          },
          {
            name: "Access to Buyer RFQs (买家采购需求)",
            basic: "No",
            premium: "Yes",
            vip: "Yes",
            strategic: "Priority Access",
          },
          {
            name: "Participation in Sourcing Projects (采购项目参与)",
            basic: "No",
            premium: "Limited",
            vip: "Yes",
            strategic: "Priority",
          },
          {
            name: "Introduction to Purchasing Managers (对接采购经理)",
            basic: "No",
            premium: "No",
            vip: "Yes",
            strategic: "Priority",
          },
          {
            name: "Introduction to Senior Management (对接高管)",
            basic: "No",
            premium: "No",
            vip: "Limited",
            strategic: "Yes",
          },
          {
            name: "Access to Foreign Buyer Executives (对接海外采购企业高管)",
            basic: "None",
            premium: "None",
            vip: "Limited Access",
            strategic: "Priority Access",
          },
        ],
      },
      {
        category: "Promotion & Executive Networking (推广与高管网络)",
        items: [
          {
            name: "Social Media Promotion (社交媒体推广)",
            basic: "No",
            premium: "Monthly",
            vip: "Weekly",
            strategic: "Dedicated Campaigns",
          },
          {
            name: "Dedicated Account Manager (专属客户经理)",
            basic: "No",
            premium: "No",
            vip: "Yes",
            strategic: "Senior Account Manager",
          },
          {
            name: "Business Consultation (商务咨询服务)",
            basic: "No",
            premium: "No",
            vip: "Quarterly",
            strategic: "Unlimited",
          },
          {
            name: "International Business Matching (国际商务配对)",
            basic: "No",
            premium: "No",
            vip: "Yes",
            strategic: "Priority",
          },
          {
            name: "Trade Mission Invitations (商务考察邀请)",
            basic: "No",
            premium: "No",
            vip: "Yes",
            strategic: "VIP Priority",
          },
          {
            name: "Government & Institutional Project Access (政府及机构项目机会)",
            basic: "No",
            premium: "No",
            vip: "Limited",
            strategic: "Priority",
          },
          {
            name: "Strategic Partnership Status (战略合作伙伴身份)",
            basic: "No",
            premium: "No",
            vip: "No",
            strategic: "Yes",
          },
          {
            name: "Brand Promotion Support (品牌推广支持)",
            basic: "No",
            premium: "Limited",
            vip: "Advanced",
            strategic: "Full Support",
          },
          {
            name: "Exclusive Industry Positioning (行业独家推荐)",
            basic: "No",
            premium: "No",
            vip: "No",
            strategic: "Yes",
          },
          {
            name: "Customized Global Expansion Support (全球市场拓展支持)",
            basic: "No",
            premium: "No",
            vip: "No",
            strategic: "Yes",
          },
          {
            name: "Mobile App Listing APP 企业展示",
            basic: "Future Release",
            premium: "Future Release",
            vip: "Future Release",
            strategic: "Future Release",
          },
        ],
      },
    ],
    remarks: [
      {
        title: "Mobile Application Development | 手机应用程序开发",
        body: "The mobile application (APP) is currently under development and is expected to launch before end of 2026. (预计将于 2026 年底前正式上线)",
      },
      {
        title: "Official Communication Requirements | 官方沟通要求",
        body: "All company listings, verification procedures, and official buyer communications shall be conducted exclusively through authorized corporate emails. (仅通过企业官方邮箱进行)",
      },
      {
        title: "Listing Approval and Compliance | 企业展示审核与合规要求",
        body: "The platform reserves the right to review, approve, reject, or remove any company listing that fails to meet compliance standards. (保留对不合规企业进行审核或下架的权利)",
      },
      {
        title: "Buyer and Executive Access | 买家及高层资源对接",
        body: "Access to purchasing managers, CEOs, and chairmen is subject to availability, commercial suitability, and mutual consent. (根据合作匹配度与各方共同意愿决定)",
      },
      {
        title: "Membership Fees | 会员费用",
        body: "All membership fees are strictly non-refundable once onboarding and listing verification has commenced. (入驻与宣传服务启动后，会员费用均不予退还)",
      },
      {
        title: "Accuracy of Information | 信息真实性",
        body: "Member factories are solely responsible for ensuring that all submitted certificates, specs, videos, and company data are accurate and lawful. (会员工厂对其提交资料承担全部法律责任)",
      },
      {
        title: "No Guarantee of Orders | 不保证订单",
        body: "Membership does not guarantee orders. Commercial results depend on product competitiveness, pricing, quality, and market demand. (实际商业成果取决于产品自身竞争力与市场需求)",
      },
    ],
    footer: "SeekFactory Global Chairman Sourcing Network • ISO & SGS Audited Plants",
  };
}

/** How many comparison rows there are (the "N-Feature Comparison" tab). */
export function factoryPlanFeatureCount(content: FactoryPlanContent): number {
  return content.matrix.reduce((sum, section) => sum + section.items.length, 0);
}

/** A comparison cell: a tick for "Yes", a dash for "No", otherwise the text. */
export function matrixCell(row: FactoryPlanMatrixRow, plan: FactoryMembershipPlan): "yes" | "no" | string {
  const value = (row[plan] ?? "").trim();
  if (/^yes$/i.test(value)) return "yes";
  if (/^no$/i.test(value) || !value) return "no";
  return value;
}

/** The backend's limits on plan text. */
export const PLAN_TEXT_LIMITS = { points: 30, sections: 12, rows: 60, remarks: 20 } as const;

const PLAN_LABEL: Record<FactoryMembershipPlan, string> = {
  basic: "Basic",
  premium: "Premium",
  vip: "VIP",
  strategic: "Strategic",
};

/**
 * Plan text ready to save: trimmed, empty points, rows and remarks left out, plus what still
 * needs fixing (empty or blank strings the backend would refuse, or more items than it keeps).
 */
export function cleanFactoryPlanContent(draft: FactoryPlanContent): { content: FactoryPlanContent; errors: string[] } {
  const text = (value?: string) => (value ?? "").trim();
  const list = (values: string[]) => values.map(text).filter(Boolean);
  const errors: string[] = [];

  const plans = {} as FactoryPlanContent["plans"];
  for (const code of FACTORY_PLAN_ORDER) {
    const copy = draft.plans[code];
    const cleaned = {
      title: text(copy.title),
      titleCn: text(copy.titleCn),
      badge: text(copy.badge),
      period: text(copy.period),
      priceDetail: text(copy.priceDetail),
      priceDetailCn: text(copy.priceDetailCn),
      features: list(copy.features),
      notIncluded: list(copy.notIncluded),
    };
    if (!cleaned.title) errors.push(`Give the ${PLAN_LABEL[code]} plan a name.`);
    if (cleaned.features.length > PLAN_TEXT_LIMITS.points || cleaned.notIncluded.length > PLAN_TEXT_LIMITS.points) {
      errors.push(`${PLAN_LABEL[code]}: up to ${PLAN_TEXT_LIMITS.points} points in each list.`);
    }
    plans[code] = cleaned;
  }

  const matrix = draft.matrix
    .map((section) => ({
      category: text(section.category),
      items: section.items
        .map((row) => ({
          name: text(row.name),
          basic: text(row.basic),
          premium: text(row.premium),
          vip: text(row.vip),
          strategic: text(row.strategic),
        }))
        .filter((row) => row.name),
    }))
    .filter((section) => section.category || section.items.length);
  if (matrix.some((section) => !section.category)) errors.push("Every comparison section needs a title.");
  if (matrix.length > PLAN_TEXT_LIMITS.sections) errors.push(`Up to ${PLAN_TEXT_LIMITS.sections} comparison sections.`);
  if (matrix.some((section) => section.items.length > PLAN_TEXT_LIMITS.rows)) {
    errors.push(`Up to ${PLAN_TEXT_LIMITS.rows} rows in each comparison section.`);
  }

  const remarks = draft.remarks
    .map((remark) => ({ title: text(remark.title), body: text(remark.body) }))
    .filter((remark) => remark.title || remark.body);
  if (remarks.some((remark) => !remark.title)) errors.push("Every remark needs a title.");
  if (remarks.length > PLAN_TEXT_LIMITS.remarks) errors.push(`Up to ${PLAN_TEXT_LIMITS.remarks} remarks.`);

  const heading = text(draft.heading);
  if (!heading) errors.push("Add a heading.");

  return {
    content: { heading, intro: text(draft.intro), plans, matrix, remarks, footer: text(draft.footer) },
    errors,
  };
}
