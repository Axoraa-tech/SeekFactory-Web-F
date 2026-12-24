/**
 * Admin API client.
 *
 * All calls go through Next.js API route proxies at /api/admin/*
 * so there are ZERO cross-origin requests from the browser.
 * The Next.js server proxies to the Spring Boot backend server-to-server.
 */

import type { FactoryCertificate } from "@/entities/factory-certificate";
import type { BillingPeriod, FactoryPlanContent } from "@/entities/plan";
import type { ShowcaseMode } from "@/features/feed/load-showcase";

export type AnalyticsPeriod = 7 | 30 | 90 | 365;

export interface LabelCount { label: string; count: number }

export interface AdminAnalytics {
  periodDays: number;
  bucket: "day" | "week" | "month";
  generatedAt: string;
  totals: {
    users: number; buyers: number; suppliers: number; admins: number; activeUsers: number;
    manufacturers: number; verifiedManufacturers: number; premiumManufacturers: number;
    products: number; activeProducts: number; reels: number; reelViews: number;
    rfqs: number; pendingRfqs: number; quotes: number; conversations: number; messages: number;
  };
  kpis: { key: string; current: number; previous: number }[];
  signups: { bucketStart: string; buyers: number; suppliers: number }[];
  rfqsOverTime: { bucketStart: string; count: number }[];
  rfqsByStatus: LabelCount[];
  usersByCountry: LabelCount[];
  topRfqCategories: LabelCount[];
  recentActivity: { type: string; title: string; subtitle?: string; occurredAt: string }[];
}

export interface AdminPage<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
  counts: Record<string, number>;
}

export interface AdminUser {
  id: string; name: string; email?: string; phone?: string; role: "BUYER" | "SUPPLIER" | "ADMIN";
  authProvider?: string; companyName?: string; country?: string; active: boolean; totpEnabled: boolean;
  manufacturerId?: string; manufacturerName?: string; rfqCount: number; createdAt?: string;
}

export interface AdminManufacturer {
  id: string; slug: string; name: string; logoUrl?: string; country?: string; location?: string;
  verified: boolean; premium: boolean; planId?: string; planName?: string; ownerName?: string; ownerEmail?: string; ownerPhone?: string;
  productCount: number; reelCount: number; quoteCount: number; followerCount: number; createdAt?: string;
  verificationStatus?: VerificationStatus; submittedAt?: string;
}

/** A published seek as seen by moderation. */
export interface AdminSeekRow {
  id: string; title: string; description?: string; posterUrl?: string; videoUrl?: string;
  manufacturerId: string; manufacturerName: string; manufacturerSlug: string;
  listed: boolean; views: number; likes: number; comments: number; createdAt?: string;
}

/** A product listing as seen by moderation. */
export interface AdminProductRow {
  id: string; name: string; slug: string; imageUrl?: string;
  manufacturerId: string; manufacturerName: string; manufacturerSlug: string;
  priceInr?: number; priceMaxInr?: number | null; unit?: string; listed: boolean;
  stockStatus?: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK"; createdAt?: string;
}

export type VerificationStatus = "PENDING" | "APPROVED" | "REJECTED";

/** A category as the backend returns it. */
export interface AdminCategory {
  id: string; slug: string; name: string; parentId?: string | null; icon?: string;
  listingCount?: number; displayOrder?: number | null;
}

/** The full application an admin reviews — everything the factory has supplied. */
export interface AdminManufacturerDetail {
  id: string; slug: string; name: string; logoUrl?: string; coverUrl?: string;
  verificationStatus?: VerificationStatus; verified: boolean; premium: boolean;
  reviewedBy?: string; reviewedAt?: string; rejectionReason?: string; submittedAt?: string;
  companyRegNumber?: string; taxId?: string; registrationDate?: string; factoryAddress?: string;
  certifications: string[];
  country?: string; location?: string; yearsEstablished?: number; factorySize?: string;
  employees?: string; description?: string; chairmanName?: string; websiteUrl?: string;
  exportCountries: string[]; categories: string[];
  ownerId?: string; ownerName?: string; ownerEmail?: string; ownerPhone?: string;
  ownerCountry?: string; ownerCompanyName?: string; ownerJoinedAt?: string;
  productCount: number; reelCount: number; quoteCount: number; followerCount: number;
  planId?: string; planName?: string; createdAt?: string;
  /** Product allowance: live (not deleted) products against the limit. */
  productLimit?: number; liveProductCount?: number; profileVideoUrl?: string;
  /** Certificate documents the factory uploaded on its profile (older backends omit it). */
  certificateDocuments?: FactoryCertificate[];
  /** Membership plan code: basic, premium, vip or strategic. */
  membershipPlan?: string;
  /** Business licence uploaded for verification (private); open it at /api/admin/manufacturers/{id}/license. */
  businessLicenseName?: string; businessLicenseUploadedAt?: string;
}

export type ProductLimitRequestStatus = "PENDING" | "APPROVED" | "REJECTED";

/** A factory asking for a higher product limit. Handled manually; no payment is involved. */
export interface AdminProductLimitRequestRow {
  id: string; manufacturerId: string; manufacturerName: string; manufacturerSlug?: string;
  ownerName?: string; ownerEmail?: string;
  /** Live values now. */
  productCount: number; productLimit: number;
  /** What the factory had when it asked. */
  countAtRequest: number; limitAtRequest: number; requestedLimit: number;
  message?: string; status: ProductLimitRequestStatus; adminNote?: string;
  reviewedBy?: string; reviewedAt?: string; createdAt?: string;
}

export type ReportTargetType = "SEEK" | "PRODUCT" | "COMMENT" | "MESSAGE" | "MANUFACTURER" | "USER";
export type ReportReason = "SPAM" | "SCAM" | "OFFENSIVE" | "INAPPROPRIATE" | "IP" | "OTHER";
export type ReportStatus = "OPEN" | "RESOLVED" | "DISMISSED";

/** A user's report of objectionable content or an account, as admins review it. */
export interface AdminReportRow {
  id: string; targetType: ReportTargetType; targetId: string;
  /** Comment or message text, seek title, product name, factory or user name. */
  targetPreview?: string;
  /** False once the content is gone (removed by an admin or its author). */
  targetAvailable: boolean;
  reason: ReportReason; details?: string;
  reporterId: string; reporterName?: string; reporterEmail?: string;
  reportedUserId?: string; reportedUserName?: string;
  status: ReportStatus; adminNote?: string; action?: "NONE" | "CONTENT_REMOVED";
  createdAt?: string; reviewedAt?: string; reviewedBy?: string;
}

/** removeContent only applies with RESOLVED. */
export interface AdminReportDecision {
  status: Exclude<ReportStatus, "OPEN">;
  note?: string;
  removeContent?: boolean;
}

export interface AdminRfq {
  id: string; referenceNumber: string; productName: string; quantity: string; unit?: string;
  targetPrice?: string; currency?: string; incoterm?: string; companyName?: string; details?: string;
  categoryName?: string; buyerName?: string; buyerEmail?: string; status: string; quoteCount: number; createdAt?: string;
}

export interface AdminPlan {
  id: string; name: string; priceUsd: number; featuresJson?: string; manufacturerCount: number; createdAt?: string;
}

export interface AdminManufacturerPlan {
  code: "basic" | "premium" | "vip" | "strategic";
  name: string;
  /** Yearly price in US dollars (Basic: the fee factories pay once the free places are taken). */
  priceUsd: number;
  /** 1000 means unlimited. */
  productLimit: number;
  /** Video seeks a factory on the plan may post; 1000 means unlimited. */
  videoLimit?: number;
  /** Basic only: approved factories that get the Basic listing free. */
  freeSlots?: number;
  /** Basic only: approved factories so far. */
  freeSlotsUsed?: number;
}

/** What an admin saves for a factory plan; limits of 1000 mean unlimited. */
export interface AdminManufacturerPlanInput {
  priceUsd: number;
  productLimit: number;
  videoLimit: number;
  /** Basic only. */
  freeSlots?: number;
}

export interface AdminBuyerPlan {
  /** Lower case: free, pro, enterprise */
  code: string; name: string; priceInr: number; priceCny: number; billingPeriod?: BillingPeriod; features: string[];
}

export type PaymentStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface AdminPaymentRow {
  id: string; accountType: "BUYER" | "MANUFACTURER"; planName: string; currency: string; amount: number;
  status: PaymentStatus; payerName?: string; payerEmail?: string; payerCompany?: string; payerCountry?: string;
  createdAt?: string;
}

export interface AdminPaymentDetail {
  id: string; accountType: "BUYER" | "MANUFACTURER"; planName: string; planCode?: string; region: string;
  currency: string; amount: number; payerReference?: string; status: PaymentStatus;
  userId: string; payerName?: string; payerEmail?: string; payerPhone?: string; payerCompany?: string;
  payerCountry?: string; payerAddress?: string; manufacturerId?: string; manufacturerName?: string;
  proofContentType: string; proofFilename?: string; proofSize: number;
  reviewedBy?: string; reviewedAt?: string; rejectionReason?: string; createdAt?: string;
}

export interface AdminShowcase {
  mode: ShowcaseMode;
  autoplay: boolean;
  showProfile: boolean;
  showPhotos: boolean;
  updatedAt?: string;
  updatedBy?: string;
}

export type AdminAlertSettings = {
  enabled: boolean;
  recipients: string[];
  newUser: boolean;
  newManufacturer: boolean;
  newContent: boolean;
  newPayment: boolean;
  /** Someone reported content or an account. Absent from older backends. */
  newReport?: boolean;
  updatedAt?: string | null;
};

export class AdminApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

/** Calls the authenticated admin proxy (/api/admin/* -> backend /api/v1/admin/*). */
async function adminRequest<T>(path: string, init?: RequestInit & { query?: Record<string, string | number | undefined> }): Promise<T> {
  const params = new URLSearchParams();
  Object.entries(init?.query ?? {}).forEach(([k, v]) => {
    if (v !== undefined && v !== "") params.set(k, String(v));
  });
  const qs = params.toString();
  const res = await fetch(`/api/admin/${path}${qs ? `?${qs}` : ""}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    throw new AdminApiError(data.message || `Request failed (${res.status})`, res.status);
  }
  return data.data as T;
}

type ListQuery = { q?: string; page?: number; size?: number };

export const adminData = {
  users: (query: ListQuery & { role?: string; status?: string }) =>
    adminRequest<AdminPage<AdminUser>>("users", { query }),
  setUserActive: (id: string, active: boolean) =>
    adminRequest<void>(`users/${id}/activate`, { method: "PUT", query: { active: String(active) } }),

  manufacturers: (query: ListQuery & { filter?: string }) =>
    adminRequest<AdminPage<AdminManufacturer>>("manufacturers", { query }),
  manufacturer: (id: string) => adminRequest<AdminManufacturerDetail>(`manufacturers/${id}`),
  /** Approve, or reject with a reason the manufacturer will be shown. */
  reviewManufacturer: (id: string, approve: boolean, reason?: string) =>
    adminRequest<void>(`manufacturers/${id}/review`, {
      method: "PUT",
      query: { approve: String(approve), reason },
    }),
  setPlan: (id: string, planId?: string) =>
    adminRequest<void>(`manufacturers/${id}/plan`, { method: "PUT", query: { planId } }),
  /** Existing products are never removed when the limit is lowered. */
  setProductLimit: (id: string, limit: number) =>
    adminRequest<void>(`manufacturers/${id}/product-limit`, { method: "PUT", query: { limit } }),

  productLimitRequests: (query: ListQuery & { status?: string }) =>
    adminRequest<AdminPage<AdminProductLimitRequestRow>>("product-limit-requests", { query }),
  /** approvedLimit defaults to the requested limit. */
  approveProductLimitRequest: (id: string, approvedLimit?: number, note?: string) =>
    adminRequest<void>(`product-limit-requests/${id}/approve`, {
      method: "PUT",
      body: JSON.stringify({ approvedLimit, note: note || undefined }),
    }),
  rejectProductLimitRequest: (id: string, note: string) =>
    adminRequest<void>(`product-limit-requests/${id}/reject`, { method: "PUT", body: JSON.stringify({ note }) }),

  /** Reports of objectionable content and accounts (status OPEN|RESOLVED|DISMISSED|ALL, type = target type). */
  reports: (query: ListQuery & { status?: string; type?: string }) =>
    adminRequest<AdminPage<AdminReportRow>>("reports", { query }),
  /** Resolving also resolves the other open reports on the same target. */
  decideReport: (id: string, decision: AdminReportDecision) =>
    adminRequest<AdminReportRow>(`reports/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify({ ...decision, note: decision.note || undefined }),
    }),

  rfqs: (query: ListQuery & { status?: string }) =>
    adminRequest<AdminPage<AdminRfq>>("rfqs", { query }),
  setRfqStatus: (id: string, status: string) =>
    adminRequest<void>(`rfqs/${id}/status`, { method: "PUT", body: JSON.stringify({ status }) }),

  payments: (query: ListQuery & { status?: string }) =>
    adminRequest<AdminPage<AdminPaymentRow>>("payments", { query }),
  payment: (id: string) => adminRequest<AdminPaymentDetail>(`payments/${id}`),
  approvePayment: (id: string) => adminRequest<void>(`payments/${id}/approve`, { method: "PUT" }),
  rejectPayment: (id: string, reason: string) =>
    adminRequest<void>(`payments/${id}/reject`, { method: "PUT", body: JSON.stringify({ reason }) }),
  /** Same-origin URL that streams the proof through the admin session cookie. */
  paymentProofUrl: (id: string) => `/api/admin/payments/${id}/proof`,

  buyerPlans: () => adminRequest<AdminBuyerPlan[]>("pricing/buyer-plans"),
  /** Factory membership plans (seller hub "Global Enterprise Membership Plans"): annual USD price. */
  manufacturerPlans: () => adminRequest<AdminManufacturerPlan[]>("pricing/manufacturer-plans"),
  /** Price, product and video limits, and for Basic the free places. */
  setManufacturerPlan: (code: string, plan: AdminManufacturerPlanInput) =>
    adminRequest<void>(`pricing/manufacturer-plans/${code}`, { method: "PUT", body: JSON.stringify(plan) }),
  /** Factory plan text (cards, comparison table, remarks); null while the built-in text applies. */
  factoryPlanContent: () => adminRequest<FactoryPlanContent | null>("settings/factory-plan-content"),
  saveFactoryPlanContent: (content: FactoryPlanContent) =>
    adminRequest<FactoryPlanContent>("settings/factory-plan-content", { method: "PUT", body: JSON.stringify(content) }),
  /** Back to the built-in text. */
  resetFactoryPlanContent: () => adminRequest<void>("settings/factory-plan-content", { method: "DELETE" }),
  /** Prices, the name buyers see and the billing period; leave name or period out to keep the current one. */
  setBuyerPlan: (code: string, plan: { priceInr: number; priceCny: number; name?: string; billingPeriod?: BillingPeriod }) =>
    adminRequest<void>(`pricing/buyer-plans/${code}`, { method: "PUT", body: JSON.stringify(plan) }),

  plans: () => adminRequest<AdminPlan[]>("pricing/plans"),
  createPlan: (plan: { name: string; priceUsd: number; features: string[] }) =>
    adminRequest<void>("pricing/plans", { method: "POST", body: JSON.stringify(plan) }),
  updatePlan: (id: string, plan: { name: string; priceUsd: number; features: string[] }) =>
    adminRequest<void>(`pricing/plans/${id}`, { method: "PUT", body: JSON.stringify(plan) }),
  deletePlan: (id: string) => adminRequest<void>(`pricing/plans/${id}`, { method: "DELETE" }),

  /** Buyer-site order of sibling categories (main categories, or one category's subcategories). */
  reorderCategories: (ids: string[]) =>
    adminRequest<unknown>("categories/order", { method: "PUT", body: JSON.stringify({ ids }) }),
  /** Add a main category (no parentId) or a subcategory of a main category. */
  createCategory: (input: { name: string; parentId?: string }) =>
    adminRequest<AdminCategory>("categories", { method: "POST", body: JSON.stringify(input) }),
  /** Delete a category without subcategories; its products move to `moveProductsTo` (required when it has any). */
  deleteCategory: (id: string, moveProductsTo?: string) =>
    adminRequest<{ movedProducts: number }>(`categories/${encodeURIComponent(id)}`, { method: "DELETE", query: { moveProductsTo } }),

  /** Email alerts to admins: on/off, recipients and which events. */
  alerts: () => adminRequest<AdminAlertSettings>("settings/alerts"),
  saveAlerts: (s: AdminAlertSettings) =>
    adminRequest<AdminAlertSettings>("settings/alerts", { method: "PUT", body: JSON.stringify(s) }),
  testAlerts: () => adminRequest<{ sent: number }>("settings/alerts/test", { method: "POST" }),

  showcase: () => adminRequest<AdminShowcase>("settings/feed-showcase"),
  publishShowcase: (s: Pick<AdminShowcase, "mode" | "autoplay" | "showProfile" | "showPhotos">) =>
    adminRequest<AdminShowcase>("settings/feed-showcase", { method: "PUT", body: JSON.stringify(s) }),

  /** Content moderation: browse and take down seeks/products from any manufacturer. */
  content: {
    listSeeks: (query: ListQuery) => adminRequest<AdminPage<AdminSeekRow>>("content/seeks", { query }),
    listProducts: (query: ListQuery) => adminRequest<AdminPage<AdminProductRow>>("content/products", { query }),
    deleteSeek: (id: string) => adminRequest<void>(`content/seeks/${id}`, { method: "DELETE" }),
    deleteProduct: (id: string) => adminRequest<void>(`content/products/${id}`, { method: "DELETE" }),
  },

  inviteAdmin: (email: string) =>
    adminRequest<{ token: string }>("auth/invite", { method: "POST", body: JSON.stringify({ email }) }),
};

/** How long sign-in may take before the page gives up and lets the admin retry. */
const LOGIN_TIMEOUT_MS = 25_000;

export const adminApi = {
  /**
   * Set up admin password using an invite token.
   * Returns a QR code URI for TOTP setup on success.
   */
  async setupPassword(token: string, email: string, password: string) {
    const res = await fetch("/api/admin/setup-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, email, password }),
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Failed to set up password");
    }

    return {
      qrCodeUri: data.data.qrCodeUri || data.data.qr_code_uri,
      secret: data.data.secret
    };
  },

  /**
   * Login as an admin using email, password, and TOTP.
   * Returns access token on success.
   */
  async login(email: string, password: string, totpCode: string) {
    // Never spin forever: a server that does not answer becomes a clear, retryable error
    let res: Response;
    try {
      res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, code: totpCode }),
        signal: AbortSignal.timeout(LOGIN_TIMEOUT_MS),
      });
    } catch {
      throw new Error("The server is taking too long to answer. Please try again with a new code.");
    }

    const data = await res.json().catch(() => ({ success: false, message: "Sign-in failed. Please try again." }));
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Invalid credentials");
    }

    // Tokens are held in the HttpOnly admin_token cookie and never returned to the browser
    return data.data;
  },

  /**
   * Log out the admin by clearing the admin_token cookie.
   */
  async logout() {
    await fetch("/api/admin/logout", { method: "POST" });
  },

  /**
   * Fetch live platform analytics for a rolling period (7, 30, 90 or 365 days).
   */
  async getAnalytics(days: AnalyticsPeriod): Promise<AdminAnalytics> {
    const res = await fetch(`/api/admin/dashboard/analytics?days=${days}`, { cache: "no-store" });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw Object.assign(new Error(data.message || "Failed to fetch analytics"), { status: res.status });
    }
    return data.data;
  },
};
