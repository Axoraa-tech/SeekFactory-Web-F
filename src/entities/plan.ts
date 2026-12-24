import type { BuyerPlanTier } from "./user";

/** How a buyer plan's price is described. Wording only: nothing renews or expires by itself. */
export type BillingPeriod = "ONE_TIME" | "MONTHLY" | "YEARLY";

export type BuyerPlan = {
  code: BuyerPlanTier;
  name: string;
  priceInr: number;
  priceCny: number;
  /** Missing from an older backend: treated as one-time. */
  billingPeriod?: BillingPeriod;
  features: string[];
};

export type PlanPaymentStatus = "PENDING" | "APPROVED" | "REJECTED";

/** A factory's membership plan (seller hub "Global Enterprise Membership Plans"). */
export type FactoryMembershipPlan = "basic" | "premium" | "vip" | "strategic";

/** One factory plan card: what the plan is called and what it includes. */
export type FactoryPlanCopy = {
  title: string;
  titleCn?: string;
  badge?: string;
  period?: string;
  priceDetail?: string;
  priceDetailCn?: string;
  /** Included, one point per line. */
  features: string[];
  notIncluded: string[];
};

/** A comparison row: what each plan gets. "Yes" shows a tick, "No" a dash, anything else as written. */
export type FactoryPlanMatrixRow = { name: string } & Partial<Record<FactoryMembershipPlan, string>>;

export type FactoryPlanMatrixSection = { category: string; items: FactoryPlanMatrixRow[] };

export type FactoryPlanRemark = { title: string; body?: string };

/**
 * Text of the factory membership plans (seller hub "Global Enterprise Membership Plans"). Admins
 * edit it; prices and product limits are set separately.
 */
export type FactoryPlanContent = {
  heading: string;
  intro?: string;
  plans: Record<FactoryMembershipPlan, FactoryPlanCopy>;
  matrix: FactoryPlanMatrixSection[];
  remarks: FactoryPlanRemark[];
  footer?: string;
  /** Read-only: when an admin last saved it. */
  updatedAt?: string;
  /** Read-only, admin only: who saved it. */
  updatedBy?: string;
};

/**
 * Any plan that is paid for with a payment proof: a buyer plan or a factory plan (Basic only once
 * its yearly fee is due).
 */
export type PaidPlanCode = BuyerPlanTier | FactoryMembershipPlan;

/** A buyer's payment request for a paid plan, decided by an admin. */
export type PlanPayment = {
  id: string;
  planName: string;
  planCode: BuyerPlanTier;
  currency: string;
  amount: number;
  status: PlanPaymentStatus;
  rejectionReason?: string;
  createdAt?: string;
  reviewedAt?: string;
};

export type PlanPaymentInput = {
  plan: PaidPlanCode;
  region: "india" | "china";
  reference?: string;
  file: File;
};

/** Display conversion: 1 unit of base = rate units of each currency. */
export type ExchangeRates = {
  base: string;
  rates: Record<string, number>;
};
