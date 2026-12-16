import type { Category } from "@/entities/category";
import type { FactoryCertificate } from "@/entities/factory-certificate";
import type { Conversation, MessageOrderContext } from "@/entities/message";
import type { Manufacturer } from "@/entities/manufacturer";
import type { AppNotification } from "@/entities/notification";
import type { Product, StockStatus } from "@/entities/product";
import type { FeedTab, Reel, ReelReaction } from "@/entities/reel";
import type { ReelComment, ReelCommentReply } from "@/entities/comment";
import type { RfqDraft, RfqItem } from "@/entities/rfq";
import type { Cart, CheckoutLine, NewOrderRequest, OrderContact, OrderRequest, OrderStatus } from "@/entities/order";
import type { BuyerPlanTier, BuyerProfile } from "@/entities/user";
import type { BuyerPlan, ExchangeRates, FactoryMembershipPlan, FactoryPlanContent, PlanPayment, PlanPaymentInput } from "@/entities/plan";
import type { JoinInput, LoginInput } from "@/features/auth/session-cookie";
import type { Portal } from "@/features/auth/auth-tokens";
import type { SellerStats } from "@/features/factory/types";

export type FeedItem = {
  reel: Reel;
  manufacturer: Manufacturer;
  primaryProductSlug?: string;
  products?: Product[];
  /** Whether the signed-in viewer follows this seek's factory; undefined for guests. */
  followingManufacturer?: boolean;
};

export type ManufacturerDetail = {
  manufacturer: Manufacturer;
  products: Product[];
  reels: Reel[];
  /** Certification names the factory declared (e.g. "ISO 9001"); empty when none. */
  certifications: string[];
  /** Share of recent RFQs quoted on; null until the factory has received RFQs. */
  responseRatePercent: number | null;
  avgResponseTimeHours: number | null;
  /** Undefined for guests. */
  followedByMe?: boolean;
};

export type ProductDetail = {
  product: Product;
  manufacturer: Manufacturer;
  related: Product[];
};

/** The factory behind a recommended product: just what a product card shows. */
export type RecommendedFactory = Pick<Manufacturer, "id" | "slug" | "name" | "logoUrl" | "country" | "verified">;

/** Feed side-panel products: the viewer's interests first, topped up with trending. */
export type RecommendedProducts = {
  /** false when nothing matched the viewer's activity or searches (plain trending). */
  personalized: boolean;
  products: Product[];
  manufacturers: RecommendedFactory[];
};

export type SearchResult = {
  products: Product[];
  manufacturers: Manufacturer[];
  reels: FeedItem[];
};

/** The signed-in profile, plus whether this was the account's very first sign-in. */
export type SignInResult = BuyerProfile & { firstLogin?: boolean };

export interface SessionRepository {
  getCurrentUser(portal?: Portal): Promise<BuyerProfile | null>;
  join(input: JoinInput): Promise<SignInResult>;
  login(input: LoginInput): Promise<SignInResult>;
  /** Buyer sign-in (or sign-up) with a Google Identity Services ID token. */
  loginWithGoogle(idToken: string): Promise<SignInResult>;
  logout(role?: BuyerProfile["role"]): Promise<void>;
  updateProfile(input: {
    name?: string;
    companyName?: string;
    industry?: string;
    country?: string;
    phone?: string;
    taxId?: string;
    address?: string;
    avatarUrl?: string;
  }): Promise<BuyerProfile>;
  /** Switches the buyer's membership tier. Paid tiers are refused here: they need an approved payment. */
  updatePlan(plan: BuyerPlanTier): Promise<BuyerProfile>;
  /** Uploads proof of payment for a paid plan; an admin approves it before the plan activates. */
  submitPlanPayment(input: PlanPaymentInput): Promise<PlanPayment>;
  /** The signed-in buyer's payment requests, newest first (empty for guests). */
  listMyPlanPayments(): Promise<PlanPayment[]>;
}

export interface FeedRepository {
  /** First page, for server-rendered discovery. */
  list(tab: FeedTab): Promise<FeedItem[]>;
  /** Backend pages are at most 50 items; a short page marks the end. */
  listPage(tab: FeedTab, page: number, size?: number): Promise<FeedItem[]>;
  addReel(reel: Reel): Promise<void>;
  /** Same reaction again removes it; another one replaces it. */
  likeReel(reelId: string, reaction?: ReelReaction): Promise<{ liked: boolean; likesCount: number; reaction?: ReelReaction | null }>;
  saveReel(reelId: string): Promise<{ saved: boolean; savesCount: number }>;
  /** Counts a share (link copy / native share); works for guests. */
  shareReel(reelId: string): Promise<{ sharesCount: number }>;
  /** Seeks the signed-in user saved. */
  listSaved(): Promise<FeedItem[]>;
  /** Seek impression for seller analytics; viewerId dedupes guests. Never throws for tracking failures. */
  recordView(reelId: string, viewerId?: string): Promise<void>;
}

export interface ManufacturerRepository {
  listVerified(limit?: number): Promise<Manufacturer[]>;
  getBySlug(slug: string): Promise<ManufacturerDetail | null>;
  listAll(): Promise<Manufacturer[]>;
  toggleFollow(manufacturerId: string): Promise<{ following: boolean; followerCount: number }>;
  /** Factories the signed-in user follows. */
  listFollowing(): Promise<Manufacturer[]>;
}

export interface ProductRepository {
  listTrending(limit?: number): Promise<Product[]>;
  getBySlug(slug: string): Promise<ProductDetail | null>;
  /** Products in the category or any of its subcategories (id or slug). */
  listByCategory(categoryId: string): Promise<Product[]>;
  /**
   * Every buyer-visible product in one request (the feed's complete catalogue). Optional so
   * callers can fall back to one listByCategory per top-level category on an older backend.
   */
  listCatalog?(): Promise<Product[]>;
  toggleSave(productId: string): Promise<{ saved: boolean }>;
  toggleLike(productId: string): Promise<{ liked: boolean; likesCount: number }>;
  /** Products the signed-in user saved. */
  listSaved(): Promise<Product[]>;
  /**
   * Products for the viewer: matched to their orders, cart, saves, RFQs, product views and recent
   * searches (newest first), then trending. A factory's own products are left out.
   */
  listRecommended(options: { limit?: number; viewerId?: string; searchTerms?: string[] }): Promise<RecommendedProducts>;
  addProduct(product: Product): Promise<void>;
  /** Product detail view for seller analytics; viewerId dedupes guests. Never throws for tracking failures. */
  recordView(productId: string, viewerId?: string): Promise<void>;
}

export type MessageAttachment = {
  name: string;
  size: string;
  /** Backend path (e.g. /api/v1/conversations/{id}/attachments/{key}); use attachmentHref() to display. */
  url?: string;
  /** image/png, image/jpeg, application/pdf, ... */
  contentType?: string;
};

export type MessageItem = {
  id: string;
  conversationId: string;
  senderId?: string;
  senderType?: string;
  senderName?: string;
  senderAvatarUrl?: string;
  sender: "user" | "factory";
  text: string;
  time: string;
  attachment?: MessageAttachment;
  /** The order this message is about, if the sender picked one. */
  order?: MessageOrderContext;
  isRead?: boolean;
  /** ISO time of the sender's last edit; absent when never edited. */
  editedAt?: string;
  /** The sender deleted it for everyone: text and attachment are gone. */
  deleted?: boolean;
};

export interface MessageRepository {
  listRecent(limit?: number): Promise<(Conversation & { manufacturer: Manufacturer })[]>;
  getMessages(conversationId: string): Promise<MessageItem[]>;
  sendMessage(
    conversationId: string,
    text: string,
    attachment?: MessageAttachment,
    context?: { orderId?: string; clientMessageId?: string }
  ): Promise<MessageItem>;
  /** Upload an image/PDF to this conversation; pass the result to sendMessage. */
  uploadAttachment(conversationId: string, file: File): Promise<MessageAttachment>;
  /** Orders between this conversation's buyer and factory (for the context picker). */
  listConversationOrders(conversationId: string): Promise<OrderRequest[]>;
  startConversation(manufacturerId: string, initialMessage?: string): Promise<Conversation & { manufacturer: Manufacturer }>;
  markAsRead(conversationId: string): Promise<void>;
  /** Sender only, within 15 minutes of sending. */
  editMessage(conversationId: string, messageId: string, text: string): Promise<MessageItem>;
  /** Sender only: deletes it for everyone; it stays in the thread as deleted. */
  deleteMessage(conversationId: string, messageId: string): Promise<MessageItem>;
  /** Unread messages across all of the viewer's conversations (0 for guests). */
  unreadCount(): Promise<number>;
  onMessageStream(conversationId: string, callback: (message: MessageItem) => void): () => void;
}

export interface CategoryRepository {
  list(): Promise<Category[]>;
  listRoots(): Promise<Category[]>;
  listChildren(parentIdOrSlug: string): Promise<Category[]>;
  getBySlug(slug: string): Promise<Category | null>;
}

export interface NotificationRepository {
  list(): Promise<AppNotification[]>;
  unreadCount(): Promise<number>;
  markAllAsRead(): Promise<void>;
  markAsRead(id: string): Promise<void>;
  deleteNotification(id: string): Promise<void>;
}

export interface RfqRepository {
  submit(draft: RfqDraft): Promise<{ ok: true; id: string; referenceNumber?: string }>;
  listMyRfqs(): Promise<RfqItem[]>;
  /** One of the buyer's RFQs with every factory quote on it. */
  getMine(rfqId: string): Promise<RfqItem>;
  cancel(rfqId: string): Promise<RfqItem>;
  /** Accepting a quote places an order with that factory. */
  acceptQuote(rfqId: string, quoteId: string, contact: OrderContact): Promise<RfqItem>;
  rejectQuote(rfqId: string, quoteId: string): Promise<RfqItem>;
}

export interface CommentRepository {
  listByReelId(reelId: string): Promise<ReelComment[]>;
  addComment(reelId: string, content: string, user?: { name: string; avatarUrl: string; companyName?: string }): Promise<ReelComment>;
  /** A product's comments (the photo cards); replies and likes use the same calls as seeks. */
  listByProductId(productId: string): Promise<ReelComment[]>;
  addProductComment(productId: string, content: string): Promise<ReelComment>;
  addReply(commentId: string, content: string, user?: { name: string; avatarUrl: string; companyName?: string }): Promise<ReelCommentReply>;
  /** Likes or unlikes a comment or reply. */
  toggleLike(commentId: string): Promise<{ liked: boolean; likes: number }>;
}

export interface SearchRepository {
  /** Searches products, factories and seeks. category = id or slug and includes subcategories. */
  /** `types` limits what is searched (e.g. Explore shows no seeks); omitted means everything. */
  query(params: { q?: string; category?: string; limit?: number; types?: ("products" | "manufacturers" | "reels")[] }): Promise<SearchResult>;
}

export type UploadKind = "image" | "document";

export interface MediaRepository {
  /** Browser-only: uploads a profile photo or an RFQ / chat attachment. */
  upload(file: File, kind: UploadKind): Promise<UploadedMedia>;
}

/** A factory membership plan's annual price, set by admins (Admin > Pricing Config). */
export type ManufacturerPlanPrice = {
  code: "basic" | "premium" | "vip" | "strategic";
  name: string;
  /** Yearly price in US dollars (Basic: the fee after the free places). */
  priceUsd: number;
  /** Products a factory on the plan may list; 1000 means unlimited. Absent from older backends. */
  productLimit?: number;
  /** Video seeks a factory on the plan may post; 1000 means unlimited. Absent from older backends. */
  videoLimit?: number;
  /** Basic only: approved factories that get the Basic listing free. */
  freeSlots?: number;
  /** Basic only: approved factories so far. */
  freeSlotsUsed?: number;
};

export interface PlatformRepository {
  listBuyerPlans(): Promise<BuyerPlan[]>;
  listManufacturerPlans(): Promise<ManufacturerPlanPrice[]>;
  /** Plan text an admin saved for the factory membership plans; null means the built-in text. */
  getFactoryPlanContent(): Promise<FactoryPlanContent | null>;
  getExchangeRates(): Promise<ExchangeRates>;
}

/** document = PDF (product datasheets). */
export type MediaKind = "image" | "video" | "document";

export type UploadedMedia = {
  url: string;
  contentType: string;
  size: number;
};

export type NewFactoryProduct = {
  name: string;
  imageUrl: string;
  description?: string;
  priceInr: number;
  /** Optional range maximum (>= priceInr). On update, omission preserves the saved maximum; null explicitly clears it. */
  priceMaxInr?: number | null;
  unit?: string;
  moq?: string;
  categoryId: string;
  specs?: Record<string, string>;
  /** Full gallery (max 8); the first entry becomes the cover. */
  imageUrls?: string[];
  /** One optional product video, independent of linked Seeks. Empty string clears on update. */
  videoUrl?: string;
  datasheetUrl?: string;
  datasheetName?: string;
};

/** Partial product edit; omitted fields stay unchanged. datasheetUrl/videoUrl "" removes that attachment. */
export type FactoryProductUpdate = Partial<Omit<NewFactoryProduct, "imageUrl">>;

/** Partial seek edit; omitted fields stay unchanged. */
export type FactorySeekUpdate = Partial<Omit<NewFactorySeek, "categoryIds">>;

export type VerificationStatus = "PENDING" | "APPROVED" | "REJECTED";

/** The seller's own verification application (private: holds tax/registration ids). */
export type FactoryVerification = {
  status: VerificationStatus;
  submitted: boolean;
  submittedAt?: string;
  reviewedAt?: string;
  rejectionReason?: string;
  companyRegNumber?: string;
  taxId?: string;
  registrationDate?: string;
  factoryAddress?: string;
  certifications: string[];
  /** File name of the uploaded business licence (private: only the factory and admins can open it). */
  businessLicenseName?: string;
  businessLicenseUploadedAt?: string;
};

export type VerificationSubmission = {
  companyRegNumber: string;
  taxId?: string;
  registrationDate?: string;
  country?: string;
  factoryAddress: string;
  certifications: string[];
  /** Copies of the ticked certifications; added to the factory's certificates. */
  certificates?: FactoryCertificate[];
};

export type NewFactorySeek = {
  title: string;
  description?: string;
  posterUrl: string;
  videoUrl?: string;
  durationSec?: number;
  hashtags?: string[];
  productIds?: string[];
  categoryIds?: string[];
};

export type FactoryQuote = {
  quotePrice: number;
  currency?: string;
  leadTimeDays: number;
  incoterm?: string;
  notes?: string;
};

/** One request for a higher product limit; handled manually by an admin (no payment). */
export type ProductLimitRequest = {
  id: string;
  currentCount: number;
  currentLimit: number;
  requestedLimit: number;
  message?: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  adminNote?: string;
  createdAt?: string;
  reviewedAt?: string;
};

/** The factory's live (not deleted) product count against its product limit. */
export type ProductUsage = {
  productCount: number;
  productLimit: number;
  canAddProduct: boolean;
  latestRequest: ProductLimitRequest | null;
  /** The factory's membership plan; absent from older backends (treat as basic). */
  membershipPlan?: FactoryMembershipPlan;
  /** Video seeks posted (paused ones included) against the plan's video limit (1000 = unlimited). */
  videoCount?: number;
  videoLimit?: number;
  canAddVideo?: boolean;
  /** True when this Basic factory is past the free places and has not paid this year. */
  basicFeeDue?: boolean;
  /** The Basic listing's yearly price in US dollars. */
  basicPriceUsd?: number;
  /** End of the year the factory paid for Basic (ISO time), when it has. */
  basicPaidUntil?: string | null;
};

export interface FactoryRepository {
  getProfile(): Promise<Manufacturer>;
  updateProfile(data: Partial<Manufacturer>): Promise<Manufacturer>;
  getStats(): Promise<SellerStats | null>;
  getProductUsage(): Promise<ProductUsage>;
  /** Ask the admin for a higher product limit. */
  requestProductLimit(requestedLimit: number, message?: string): Promise<ProductLimitRequest>;
  /** Browser-only: uploads a device file and returns a URL usable in addProduct/addSeek/profile. */
  uploadMedia(file: File, kind: MediaKind, onProgress?: (percent: number) => void): Promise<UploadedMedia>;
  getProducts(): Promise<Product[]>;
  addProduct(data: NewFactoryProduct): Promise<Product>;
  updateProduct(id: string, data: FactoryProductUpdate): Promise<Product>;
  /** Pause (false) hides the product from buyers without deleting it. */
  setProductListed(id: string, listed: boolean): Promise<Product>;
  /** Seller-set availability shown to buyers; OUT_OF_STOCK blocks cart/checkout. */
  setProductStock(id: string, stockStatus: StockStatus): Promise<Product>;
  deleteProduct(id: string): Promise<void>;
  getSeeks(): Promise<Reel[]>;
  addSeek(data: NewFactorySeek): Promise<Reel>;
  updateSeek(id: string, data: FactorySeekUpdate): Promise<Reel>;
  setSeekListed(id: string, listed: boolean): Promise<Reel>;
  deleteSeek(id: string): Promise<void>;
  getVerification(): Promise<FactoryVerification>;
  submitVerification(data: VerificationSubmission): Promise<FactoryVerification>;
  /** Upload the business licence (PDF or image) for verification; stored privately. */
  uploadBusinessLicense(file: File): Promise<FactoryVerification>;
  /** Open (or reuse) the chat with the buyer who posted an RFQ. */
  openRfqConversation(rfqId: string): Promise<Conversation>;
  getRfqs(): Promise<RfqItem[]>;
  submitQuote(rfqId: string, quote: FactoryQuote): Promise<void>;
  /** Order requests received by this factory (includes buyer contact details). */
  getOrders(): Promise<OrderRequest[]>;
  updateOrderStatus(orderId: string, status: OrderStatus, note?: string): Promise<OrderRequest>;
  /** Open (or reuse) the chat with an order's buyer; returns the conversation (seller view). */
  openOrderConversation(orderId: string): Promise<Conversation>;
}

/** Buyer side of order requests. No payment: the factory is notified and follows up. */
/**
 * Buyer order requests (no payment). One request per product: from a product page (place),
 * the cart (checkout) or an accepted RFQ quote (rfq.acceptQuote).
 */
export interface OrderRepository {
  place(input: NewOrderRequest): Promise<OrderRequest>;
  listMine(): Promise<OrderRequest[]>;
  /** Buyer withdraws a request the factory has not confirmed yet. */
  cancel(orderId: string, reason?: string): Promise<OrderRequest>;
  getCart(): Promise<Cart>;
  /** Adds a product, or raises its quantity when already in the cart. */
  addToCart(productId: string, quantity: number): Promise<Cart>;
  updateCartQuantity(cartItemId: string, quantity: number): Promise<Cart>;
  removeFromCart(cartItemId: string): Promise<Cart>;
  /**
   * Sends cart lines to their factories as order requests and removes them from the cart:
   * the given lines (each with its own note), or every line with contact.note when omitted.
   */
  checkout(contact: OrderContact, lines?: CheckoutLine[]): Promise<OrderRequest[]>;
}

/** Password and email-verification flows (buyers and suppliers). */
export interface AccountRepository {
  changePassword(currentPassword: string, newPassword: string): Promise<void>;
  sendEmailVerification(): Promise<void>;
  /** Always resolves the same way whether or not the email has an account. */
  requestPasswordReset(email: string): Promise<void>;
  resetPassword(token: string, newPassword: string): Promise<void>;
  verifyEmail(token: string): Promise<void>;
  /**
   * Permanently deletes the signed-in account. The backend anonymises it, so chats and orders stay
   * readable for the other side as "Deleted user". Takes the password, or the word DELETE for
   * accounts without one (Google or phone sign-in). Sign out afterwards.
   */
  deleteAccount(password: string): Promise<void>;
}

export interface ApiClient {
  session: SessionRepository;
  feed: FeedRepository;
  manufacturers: ManufacturerRepository;
  products: ProductRepository;
  messages: MessageRepository;
  categories: CategoryRepository;
  notifications: NotificationRepository;
  rfq: RfqRepository;
  comments: CommentRepository;
  factory: FactoryRepository;
  search: SearchRepository;
  orders: OrderRepository;
  media: MediaRepository;
  platform: PlatformRepository;
  account: AccountRepository;
}
