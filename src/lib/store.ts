"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { dropDraft } from "./checkout-draft";
import { seedProjects } from "./seed";
import { BOT_DEFAULT } from "./site-bot";
import * as api from "@/server/actions";
import type {
  Addon,
  BotConfig,
  Coupon,
  Inquiry,
  L,
  Locale,
  Notice,
  Order,
  PayConfig,
  Payment,
  PaymentStatus,
  Project,
  Service,
  SiteChat,
  Snapshot,
  Stage,
  User,
  Wallet,
  WalletTxKind,
  VisitStats,
  CartItem,
  ShortItem,
} from "./types";

export type { PinError, PlaceOrderInput } from "@/server/actions";

export const uid = (p = "") =>
  p + (typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10));

interface State {
  locale: Locale;
  /** True once the first snapshot from the server has arrived. */
  loaded: boolean;
  sessionUserId: string | null;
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
  projects: Project[];
  pay: PayConfig;
  chat: SiteChat | null;
  chats: SiteChat[];
  bot: BotConfig;
  visits: VisitStats | null;
  /** Newest first, one line per service. Kept in the browser. */
  cart: CartItem[];
}

interface Actions {
  setLocale: (l: Locale) => void;
  refresh: () => Promise<void>;
  /** Adds a service to the cart, or updates its line; what isn't given stays as it was. */
  putCart: (i: { serviceId: string; packageId?: string; addonIds?: string[] }) => void;
  dropCart: (serviceId: string) => void;
  /** Null for a wrong email or password; the minutes to wait after too many of them. */
  signIn: (email: string, password: string) => Promise<User | { wait: number } | null>;
  signUp: (u: { name: string; email: string; password: string; company?: string; phone?: string }) => Promise<User | "exists" | "invalid">;
  /** Sets a new password with the emailed code and signs in. */
  resetPassword: (v: { email: string; code: string; password: string }) => Promise<User | "invalid" | "short" | "slow">;
  signOut: () => Promise<void>;
  /** Second admin sign-in step. Returns null when the PIN unlocked the dashboard. */
  enterPin: (pin: string) => Promise<api.PinError | null>;
  updateUser: (patch: { name?: string; phone?: string; company?: string }) => Promise<void>;

  upsertService: (s: Service) => Promise<void>;
  deleteService: (id: string) => Promise<void>;
  upsertAddon: (a: Addon) => Promise<void>;
  deleteAddon: (id: string) => Promise<void>;

  upsertCoupon: (c: Coupon) => Promise<void>;
  deleteCoupon: (id: string) => Promise<void>;
  checkCoupon: (code: string, subtotal: number) => Promise<Coupon | null>;

  placeOrder: (input: api.PlaceOrderInput) => Promise<Order>;
  setStage: (orderId: string, stage: Stage, note?: string) => Promise<void>;
  setOrderStatus: (orderId: string, status: Order["status"]) => Promise<void>;
  deleteOrders: (orderIds: string[]) => Promise<void>;
  addMessage: (orderId: string, text: string, l?: L, fileIds?: string[]) => Promise<void>;
  /** Pulls the latest messages and stage of one order. */
  syncOrder: (orderId: string) => Promise<void>;
  /** Marks an order's chat as read by the signed-in side. */
  markSeen: (orderId: string) => Promise<void>;
  setPaymentStatus: (paymentId: string, status: PaymentStatus) => Promise<void>;
  /** Pays an order from the wallet; returns why it couldn't, or null when it's paid. */
  /** Null when the price was saved and sent to the customer. */
  setOrderPrice: (q: { orderId: string; price: number; days: number }) => Promise<"paid" | "paying" | null>;
  payWithWallet: (orderId: string) => Promise<"paid" | "funds" | "notfound" | null>;
  /** Switches an order waiting for its online payment to a bank transfer. */
  payByTransfer: (orderId: string) => Promise<void>;
  adjustWallet: (w: { userId: string; amount: number; kind: WalletTxKind; note?: string; orderId?: string }) => Promise<void>;
  saveShort: (s: Parameters<typeof api.saveShort>[0]) => Promise<void>;
  arrangeShorts: (ids: string[], hidden?: { id: string; hidden: boolean }) => Promise<void>;
  removeShort: (id: string) => Promise<void>;
  /** Null when the wallet was topped up. */
  topUpWallet: (amount: number, method: "applepay" | "card") => Promise<"unavailable" | "amount" | null>;
  /** Dashboard: adds a paid top-up to its wallet. */
  approveTopUp: (id: string) => Promise<void>;
  setWalletDemo: (on: boolean) => Promise<void>;
  deleteCustomers: (ids: string[]) => Promise<void>;

  sendNotice: (n: { userId: string | null; title: L; body: L }) => Promise<void>;
  deleteNotice: (id: string) => Promise<void>;
  markNoticesRead: () => Promise<void>;

  submitInquiry: (i: Omit<Inquiry, "id" | "createdAt" | "handled">) => Promise<void>;
  toggleInquiry: (id: string) => Promise<void>;
}

const fromSnapshot = (s: Snapshot) => ({
  loaded: true,
  sessionUserId: s.me?.id ?? null,
  services: s.services,
  addons: s.addons,
  coupons: s.coupons,
  users: s.users,
  orders: s.orders,
  payments: s.payments,
  notices: s.notices,
  inquiries: s.inquiries,
  wallets: s.wallets ?? [],
  shorts: s.shorts ?? [],
  pay: s.pay,
  chat: s.chat,
  chats: s.chats,
  bot: s.bot,
  visits: s.visits ?? null,
});

export const useStore = create<State & Actions>()(
  persist(
    (set) => {
      const apply = (s: Snapshot): void => {
        set(fromSnapshot(s));
      };
      const run = <A extends unknown[]>(fn: (...a: A) => Promise<Snapshot>) => async (...a: A): Promise<void> => apply(await fn(...a));
      return {
        locale: "ar",
        loaded: false,
        sessionUserId: null,
        services: [],
        addons: [],
        coupons: [],
        users: [],
        orders: [],
        payments: [],
        notices: [],
        inquiries: [],
        wallets: [],
        shorts: [],
        projects: seedProjects,
        pay: { online: false, walletDemo: false },
        chat: null,
        chats: [],
        bot: BOT_DEFAULT,
        visits: null,
        cart: [],

        setLocale: (locale) => set({ locale }),
        putCart: (i) =>
          set((st) => {
            const old = st.cart.find((x) => x.serviceId === i.serviceId);
            const next = { serviceId: i.serviceId, packageId: i.packageId ?? old?.packageId, addonIds: i.addonIds ?? old?.addonIds ?? [] };
            return { cart: old ? st.cart.map((x) => (x === old ? next : x)) : [next, ...st.cart] };
          }),
        dropCart: (serviceId) => {
          dropDraft(serviceId);
          set((st) => ({ cart: st.cart.filter((x) => x.serviceId !== serviceId) }));
        },
        refresh: async () => {
          apply(await api.getSnapshot());
        },

        signIn: async (email, password) => {
          const r = await api.signIn(email, password);
          if ("error" in r) return r.error === "slow" ? { wait: r.minutes } : null;
          apply(r.snapshot);
          return r.snapshot.me;
        },
        signUp: async (u) => {
          const r = await api.signUp(u);
          if ("error" in r) return r.error;
          apply(r.snapshot);
          return r.snapshot.me!;
        },
        resetPassword: async (v) => {
          const r = await api.resetPassword(v);
          if ("error" in r) return r.error;
          apply(r.snapshot);
          return r.snapshot.me!;
        },
        signOut: async () => {
          apply(await api.signOut());
          dropDraft();
        },
        enterPin: async (pin) => {
          const r = await api.enterAdminPin(pin);
          if ("error" in r) return r;
          apply(r.snapshot);
          return null;
        },
        updateUser: run(api.updateProfile),

        upsertService: run(api.saveService),
        deleteService: run(api.removeService),
        upsertAddon: run(api.saveAddon),
        deleteAddon: run(api.removeAddon),
        upsertCoupon: run(api.saveCoupon),
        deleteCoupon: run(api.removeCoupon),
        checkCoupon: (code, subtotal) => api.checkCoupon(code, subtotal),

        placeOrder: async (input) => {
          const r = await api.placeOrder(input);
          apply(r.snapshot);
          return r.order;
        },
        setStage: run(api.setStage),
        setOrderStatus: run(api.setOrderStatus),
        deleteOrders: run(api.deleteOrders),
        addMessage: run(api.addMessage),
        syncOrder: async (orderId) => {
          const r = await api.pollOrder(orderId);
          if (!r) return;
          set((st) => {
            const cur = st.orders.find((o) => o.id === r.id);
            if (!cur) return {};
            const same =
              cur.messages.length === r.messages.length &&
              cur.messages.at(-1)?.id === r.messages.at(-1)?.id &&
              cur.stage === r.stage &&
              cur.status === r.status &&
              JSON.stringify(cur.seen ?? {}) === JSON.stringify(r.seen);
            return same ? {} : { orders: st.orders.map((o) => (o.id === r.id ? { ...o, ...r } : o)) };
          });
        },
        markSeen: async (orderId) => {
          const st = useStore.getState();
          const me = st.users.find((u) => u.id === st.sessionUserId);
          const side = me?.role === "admin" ? "team" : "client";
          const at = new Date().toISOString();
          set((s2) => ({ orders: s2.orders.map((o) => (o.id === orderId ? { ...o, seen: { ...o.seen, [side]: at } } : o)) }));
          await api.markOrderSeen(orderId);
        },
        setPaymentStatus: run(api.setPaymentStatus),
        setOrderPrice: async (q) => {
          const r = await api.setOrderPrice(q);
          if ("error" in r) return r.error;
          apply(r.snapshot);
          return null;
        },
        payByTransfer: async (orderId) => apply(await api.payByTransfer(orderId)),
        payWithWallet: async (orderId) => {
          const r = await api.payWithWallet(orderId);
          if ("error" in r) return r.error;
          apply(r.snapshot);
          return null;
        },
        adjustWallet: run(api.adjustWallet),
        saveShort: run(api.saveShort),
        arrangeShorts: run(api.arrangeShorts),
        removeShort: run(api.removeShort),
        topUpWallet: async (amount, method) => {
          const r = await api.topUpWallet({ amount, method });
          if ("error" in r) return r.error;
          apply(r.snapshot);
          return null;
        },
        approveTopUp: run(api.approveTopUp),
        setWalletDemo: run(api.setWalletDemo),
        deleteCustomers: run(api.deleteCustomers),

        sendNotice: run(api.sendNotice),
        deleteNotice: run(api.removeNotice),
        markNoticesRead: run(api.markNoticesRead),

        submitInquiry: async (i) => {
          await api.submitInquiry(i);
        },
        toggleInquiry: run(api.toggleInquiry),
      };
    },
    {
      name: "novix-store-v1",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      version: 4,
      // Only the language choice and the cart live in the browser; all business data comes from the server.
      partialize: (s) => ({ locale: s.locale, cart: s.cart }),
      migrate: (persisted) => ({ locale: (persisted as Partial<State>)?.locale ?? "ar" }) as State & Actions,
    },
  ),
);

export const useSessionUser = () =>
  useStore((s) => s.users.find((u) => u.id === s.sessionUserId) ?? null);
