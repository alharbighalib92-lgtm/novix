export type Locale = "en" | "ar";
export type L = { en: string; ar: string };
export type LL = { en: string[]; ar: string[] };

export type ServiceCategory = "build" | "intelligence" | "brand" | "commerce";
export type Platform = "salla" | "zid" | "shopify";

export type IconName =
  | "globe"
  | "cart"
  | "sparkles"
  | "workflow"
  | "layout"
  | "pen"
  | "rocket"
  | "wrench"
  | "puzzle"
  | "film"
  | "phone";

export interface Package {
  id: string;
  name: L;
  price: number;
  deliveryDays: number;
  revisions: number;
  features: LL;
  /** One or two sentences on who the package suits. */
  about?: L;
  popular?: boolean;
  /** The owner's label on this package, such as what only it includes. */
  badge?: ProductBadge;
}

/** A label the owner writes in the dashboard, shown on the product card. */
export type BadgeLook = "violet" | "ink" | "light";
export type BadgeIcon = "flame" | "star" | "crown" | "bolt" | "sparkle" | "none";
export interface ProductBadge {
  text: L;
  look: BadgeLook;
  icon: BadgeIcon;
}

export interface Service {
  id: string;
  slug: string;
  category: ServiceCategory;
  icon: IconName;
  /** Set for stores built on a third-party platform; shows the platform logo. */
  platform?: Platform;
  name: L;
  tagline: L;
  description: L;
  highlights: LL;
  packages: Package[];
  badge?: ProductBadge;
  /** The launch offer on this service, in percent. `price` is the offer price that is paid; this only shows the label and the price after the offer. */
  off?: number;
  /** The package price is where it starts: the owner sets the final price of each order, and only then is it paid. */
  openPrice?: boolean;
  active: boolean;
  sort: number;
  /** Orders the studio really delivered before the site opened, entered by the owner. */
  soldBefore?: number;
  /** Paid orders on the site plus `soldBefore`. Worked out for each snapshot, never stored. */
  sold?: number;
}

/** Real visits to the public site, by day in Riyadh. The owner's own visits aren't counted. */
export interface VisitStats {
  /** Visitors in the last five minutes. */
  now: number;
  /** Every day added up: someone who comes back on another day counts again. */
  total: number;
  /** The last 30 days, oldest first, with quiet days as zero. */
  days: { day: string; people: number; views: number }[];
}

/** A service the visitor started to order, kept in their browser until they order or remove it. */
export interface CartItem {
  serviceId: string;
  packageId?: string;
  addonIds: string[];
}

export interface Addon {
  id: string;
  name: L;
  price: number;
  days: number;
}

export interface Coupon {
  id: string;
  code: string;
  kind: "percent" | "fixed";
  value: number;
  active: boolean;
  expiresAt?: string;
  maxUses?: number;
  minSubtotal?: number;
  uses: number;
  label: L;
  featured?: boolean;
}

export type Role = "client" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  role: Role;
  createdAt: string;
  /** Set on the signed-in admin's own record until the dashboard PIN is entered. */
  pinPending?: boolean;
}

export const STAGES = [
  "received",
  "discovery",
  "design",
  "development",
  "review",
  "delivered",
] as const;
export type Stage = (typeof STAGES)[number];

export type PaymentMethod = "card" | "applepay" | "transfer" | "wallet";
export type PaymentStatus = "paid" | "pending" | "refunded" | "failed";

export interface Payment {
  id: string;
  /** Tuwaiq Pay transaction id, once the customer has paid online. */
  gatewayId?: string;
  orderId: string;
  userId: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  reference: string;
  last4?: string;
  createdAt: string;
  paidAt?: string;
  /** When the customer was last sent to the gateway's page, for open-price orders. */
  openedAt?: string;
}

/** A file shared in an order chat. */
export interface FileRef {
  id: string;
  name: string;
  type: string;
  size: number;
}

export interface Message {
  id: string;
  from: "client" | "team";
  text: string;
  /** Bilingual text for team templates and automatic messages. */
  l?: L;
  files?: FileRef[];
  at: string;
}

export interface StageEvent {
  stage: Stage;
  at: string;
  note?: string;
}

export type NeedAnswer = "have" | "none" | "skip";

export interface Order {
  id: string;
  userId: string;
  serviceId: string;
  packageId: string;
  addonIds: string[];
  brief: {
    projectName: string;
    description: string;
    links: string;
    deadline: string;
    language: "en" | "ar" | "both" | "other";
    /** What the customer wrote when they chose another language. */
    languageOther?: string;
  };
  /** What the customer said they have of what the service needs, and when they accepted its conditions. */
  needs?: { id: string; v: NeedAnswer; note?: string }[];
  termsAt?: string;
  subtotal: number;
  discount: number;
  vat: number;
  total: number;
  couponCode?: string;
  /** The free motion graphics clip came with this order. One per customer. */
  gift?: boolean;
  /** An order of an open-price service: the project price now, and when the owner set it. */
  quote?: { price: number; set?: string };
  paymentId: string;
  /**
   * "paying": not an order yet, hidden until its online payment. "claimed": the customer says they paid.
   * "accepted": Tuwaiq Pay sent the customer back, which it only does after a successful payment. The last two show
   * while its confirmation is awaited.
   */
  hold?: "paying" | "claimed" | "accepted";
  stage: Stage;
  history: StageEvent[];
  status: "active" | "completed" | "cancelled";
  messages: Message[];
  /** When each side last read the chat. */
  seen?: { client?: string; team?: string };
  createdAt: string;
  dueAt: string;
}

export interface Notice {
  id: string;
  userId: string | null; // null = everyone
  title: L;
  body: L;
  orderId?: string;
  createdAt: string;
  readBy: string[];
}

export interface Inquiry {
  id: string;
  name: string;
  email: string;
  company?: string;
  topic: string;
  budget?: string;
  message: string;
  createdAt: string;
  handled: boolean;
}

export interface Project {
  id: string;
  /** URL segment for the project page, e.g. /work/waqqad. */
  slug: string;
  client: string;
  title: L;
  summary: L;
  serviceSlugs: string[];
  year: number;
  /** Which screen mockup represents the project. */
  kind: "store" | "chat" | "site" | "brand" | "dashboard" | "landing";
  /** The client's own brand colors, used inside the mockup. */
  colors: { bg: string; fg: string; accent: string; soft: string };
  /** Stage the mockup sits on. */
  stage: "lav" | "ink" | "mist";
  /** The live site, shown inside the preview frame. Its address is never printed on the page. */
  live?: string;
  /** Whether the live site allows being shown inside a frame; otherwise the preview scrolls a full-page screenshot. */
  frameable?: boolean;
  /** Screenshots of the real site (desktop 16:10, mobile 390x844 at 2x, and a full-page desktop capture). */
  shots?: { desktop: string; mobile: string; full?: string; fullMobile?: string };
  /** The client's mark, shown beside the name. */
  logo?: string;
  /** Short highlights of what was built. */
  highlights?: L[];
}

export interface PayConfig {
  /** Online payment (Tuwaiq Pay) is switched on once its sign-in and webhook secret are set. */
  online: boolean;
  /** Customers may top up their wallet with a test Apple Pay / card payment while online payment is not live. */
  walletDemo: boolean;
}

export type WalletTxKind = "topup" | "refund" | "bonus" | "cashback" | "compensation" | "payment" | "adjust";

/** One movement on a wallet. Credits are positive, spending is negative. */
export interface WalletTx {
  id: string;
  kind: WalletTxKind;
  amount: number;
  note?: string;
  orderId?: string;
  at: string;
  /** Paid through the test top-up while online payment isn't live: not real money. */
  demo?: boolean;
  method?: "applepay" | "card";
}

/** A customer's NOVIX wallet: a SAR balance the team credits and the customer spends on orders. */
export interface Wallet {
  userId: string;
  balance: number;
  /** Card number shown on the wallet card (not a payment card). */
  number: string;
  txs: WalletTx[];
  createdAt: string;
}

/** Everything the signed-in visitor is allowed to see, as returned by the server. */
export interface Snapshot {
  me: User | null;
  services: Service[];
  addons: Addon[];
  coupons: Coupon[];
  users: User[];
  orders: Order[];
  payments: Payment[];
  notices: Notice[];
  inquiries: Inquiry[];
  wallets: Wallet[];
  shorts: ShortItem[];
  pay: PayConfig;
  /** This visitor's own site chat, if they started one. */
  chat: SiteChat | null;
  /** Every site chat, for the dashboard. */
  chats: SiteChat[];
  bot: BotConfig;
  /** Only for the dashboard. */
  visits: VisitStats | null;
}

/** One line of a site chat. Prepared lines carry both languages; what a person typed has only `text`. */
export interface ChatLine {
  id: string;
  from: "client" | "bot" | "team";
  text: string;
  l?: L;
  link?: { href: string; l: L };
  files?: FileRef[];
  /** The team ended the chat here, and the visitor is asked to rate it. */
  ended?: true;
  /** The visitor's rating, 1 to 5. What they wrote with it is `text`. */
  stars?: number;
  at: string;
}

/** A visitor's chat with the site's bot, and with the team once the bot hands it over. */
export interface SiteChat {
  id: string;
  /** Set when the visitor was signed in; otherwise name and phone are what they chose to leave. */
  userId?: string;
  name?: string;
  phone?: string;
  email?: string;
  /** "bot": the bot answers. "human": it stays silent and the team answers. "closed": ended by the team. */
  state: "bot" | "human" | "closed";
  /** Prepared answers given since the bot took over. */
  answers: number;
  messages: ChatLine[];
  seen?: { client?: string; team?: string };
  createdAt: string;
  updatedAt: string;
}

/** One prepared answer: the bot uses it when a question holds one of its words. */
export interface BotReply {
  id: string;
  q: L;
  /** Words or short phrases, separated by commas. */
  words: string;
  a: L;
  link?: { href: string; l: L };
  /** Shown to the visitor as a question to tap. */
  chip?: boolean;
  /** "weak" gives way when the question names a service; "small" is small talk and counts as no answer. */
  rank?: "weak" | "small";
}

export interface BotConfig {
  /** Off: the bot says only that it's passing the visitor to the team. */
  on: boolean;
  hello: L;
  handoff: L;
  replies: BotReply[];
  /** The team's one-tap replies in the dashboard. */
  quick: L[];
}

/** One video in the Shorts feed. Built-in ones live in /public/shorts; uploaded ones in the database. */
export interface ShortItem {
  id: string;
  title: L;
  caption: L;
  tags: string[];
  /** Where "Order this" takes the viewer. */
  href: string;
  src: string;
  poster: string;
  hidden: boolean;
  order: number;
  /** Bytes of an uploaded video; absent for built-in ones. */
  size?: number;
  createdAt: string;
}
