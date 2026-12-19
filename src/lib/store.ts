"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  seedAddons,
  seedCoupons,
  seedInquiries,
  seedNotices,
  seedOrders,
  seedPayments,
  seedProjects,
  seedServices,
  seedUsers,
} from "./seed";
import type {
  Addon,
  Coupon,
  Inquiry,
  L,
  Locale,
  Notice,
  Order,
  Package,
  Payment,
  PaymentMethod,
  PaymentStatus,
  Project,
  Service,
  Stage,
  User,
} from "./types";
import { STAGES } from "./types";
import { computeTotals, couponError } from "./pricing";

export const uid = (p = "") =>
  p + (typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10));

const now = () => new Date().toISOString();

const STAGE_TITLES: Record<Stage, L> = {
  received: { en: "Order received", ar: "تم استلام طلبك" },
  discovery: { en: "Your project moved to Discovery", ar: "انتقل مشروعك إلى مرحلة الاكتشاف" },
  design: { en: "Your project moved to Design", ar: "انتقل مشروعك إلى مرحلة التصميم" },
  development: { en: "Your project moved to Development", ar: "انتقل مشروعك إلى مرحلة التطوير" },
  review: { en: "Your project is ready for review", ar: "مشروعك جاهز للمراجعة" },
  delivered: { en: "Your project was delivered", ar: "تم تسليم مشروعك" },
};

export interface PlaceOrderInput {
  serviceId: string;
  packageId: string;
  addonIds: string[];
  brief: Order["brief"];
  couponCode?: string;
  method: PaymentMethod;
  last4?: string;
}

interface State {
  locale: Locale;
  sessionUserId: string | null;
  orderCounter: number;
  services: Service[];
  addons: Addon[];
  coupons: Coupon[];
  users: User[];
  orders: Order[];
  payments: Payment[];
  notices: Notice[];
  inquiries: Inquiry[];
  projects: Project[];
}

interface Actions {
  setLocale: (l: Locale) => void;
  signIn: (email: string, password: string) => User | null;
  signUp: (u: Pick<User, "name" | "email" | "password" | "company" | "phone">) => User | "exists";
  signOut: () => void;
  updateUser: (id: string, patch: Partial<Omit<User, "id" | "role">>) => void;

  upsertService: (s: Service) => void;
  deleteService: (id: string) => void;
  upsertPackage: (serviceId: string, p: Package) => void;
  deletePackage: (serviceId: string, packageId: string) => void;
  upsertAddon: (a: Addon) => void;
  deleteAddon: (id: string) => void;

  upsertCoupon: (c: Coupon) => void;
  deleteCoupon: (id: string) => void;
  findCoupon: (code: string, subtotal: number) => Coupon | null;

  placeOrder: (input: PlaceOrderInput) => Order;
  setStage: (orderId: string, stage: Stage, note?: string) => void;
  setOrderStatus: (orderId: string, status: Order["status"]) => void;
  addMessage: (orderId: string, from: "client" | "team", text: string) => void;
  setPaymentStatus: (paymentId: string, status: PaymentStatus) => void;

  sendNotice: (n: Omit<Notice, "id" | "createdAt" | "readBy">) => void;
  deleteNotice: (id: string) => void;
  markNoticesRead: (userId: string) => void;

  submitInquiry: (i: Omit<Inquiry, "id" | "createdAt" | "handled">) => void;
  toggleInquiry: (id: string) => void;

  resetDemo: () => void;
}

const initial = (): State => ({
  locale: "ar",
  sessionUserId: null,
  orderCounter: 260144,
  services: seedServices,
  addons: seedAddons,
  coupons: seedCoupons,
  users: seedUsers,
  orders: seedOrders,
  payments: seedPayments,
  notices: seedNotices,
  inquiries: seedInquiries,
  projects: seedProjects,
});

export const useStore = create<State & Actions>()(
  persist(
    (set, get) => ({
      ...initial(),

      setLocale: (locale) => set({ locale }),

      signIn: (email, password) => {
        const u = get().users.find(
          (x) => x.email.toLowerCase() === email.trim().toLowerCase() && x.password === password,
        );
        if (u) set({ sessionUserId: u.id });
        return u ?? null;
      },
      signUp: ({ name, email, password, company, phone }) => {
        const exists = get().users.some((x) => x.email.toLowerCase() === email.trim().toLowerCase());
        if (exists) return "exists";
        const u: User = {
          id: uid("u-"),
          name: name.trim(),
          email: email.trim(),
          password,
          company,
          phone,
          role: "client",
          createdAt: now(),
        };
        set((s) => ({ users: [...s.users, u], sessionUserId: u.id }));
        return u;
      },
      signOut: () => set({ sessionUserId: null }),
      updateUser: (id, patch) =>
        set((s) => ({ users: s.users.map((u) => (u.id === id ? { ...u, ...patch } : u)) })),

      upsertService: (svc) =>
        set((s) => ({
          services: s.services.some((x) => x.id === svc.id)
            ? s.services.map((x) => (x.id === svc.id ? svc : x))
            : [...s.services, svc],
        })),
      deleteService: (id) => set((s) => ({ services: s.services.filter((x) => x.id !== id) })),
      upsertPackage: (serviceId, p) =>
        set((s) => ({
          services: s.services.map((x) =>
            x.id !== serviceId
              ? x
              : {
                  ...x,
                  packages: x.packages.some((k) => k.id === p.id)
                    ? x.packages.map((k) => (k.id === p.id ? p : k))
                    : [...x.packages, p],
                },
          ),
        })),
      deletePackage: (serviceId, packageId) =>
        set((s) => ({
          services: s.services.map((x) =>
            x.id !== serviceId ? x : { ...x, packages: x.packages.filter((k) => k.id !== packageId) },
          ),
        })),
      upsertAddon: (a) =>
        set((s) => ({
          addons: s.addons.some((x) => x.id === a.id)
            ? s.addons.map((x) => (x.id === a.id ? a : x))
            : [...s.addons, a],
        })),
      deleteAddon: (id) => set((s) => ({ addons: s.addons.filter((x) => x.id !== id) })),

      upsertCoupon: (c) =>
        set((s) => ({
          coupons: s.coupons.some((x) => x.id === c.id)
            ? s.coupons.map((x) => (x.id === c.id ? c : x))
            : [...s.coupons, c],
        })),
      deleteCoupon: (id) => set((s) => ({ coupons: s.coupons.filter((x) => x.id !== id) })),
      findCoupon: (code, subtotal) => {
        const c = get().coupons.find((x) => x.code.toUpperCase() === code.trim().toUpperCase());
        if (!c || couponError(c, subtotal)) return null;
        return c;
      },

      placeOrder: (input) => {
        const s = get();
        const user = s.users.find((u) => u.id === s.sessionUserId);
        if (!user) throw new Error("Not signed in");
        const svc = s.services.find((x) => x.id === input.serviceId)!;
        const pk = svc.packages.find((p) => p.id === input.packageId)!;
        const addons = s.addons.filter((a) => input.addonIds.includes(a.id));
        const base = pk.price + addons.reduce((n, a) => n + a.price, 0);
        const coupon = input.couponCode ? s.findCoupon(input.couponCode, base) : null;
        const t = computeTotals(pk.price, addons, coupon);
        const id = `NVX-${s.orderCounter}`;
        const createdAt = now();
        const days =
          pk.deliveryDays +
          addons.reduce((n, a) => n + a.days, 0) -
          (input.addonIds.includes("add-rush") ? Math.round(pk.deliveryDays * 0.3) : 0);
        const paid = input.method !== "transfer";
        const payment: Payment = {
          id: uid("pay-"),
          orderId: id,
          userId: user.id,
          method: input.method,
          status: paid ? "paid" : "pending",
          amount: t.total,
          reference: (paid ? "TXN-" : "TRF-") + Math.random().toString(36).slice(2, 8).toUpperCase(),
          last4: input.last4,
          createdAt,
          paidAt: paid ? createdAt : undefined,
        };
        const order: Order = {
          id,
          userId: user.id,
          serviceId: svc.id,
          packageId: pk.id,
          addonIds: input.addonIds,
          brief: input.brief,
          subtotal: t.subtotal,
          discount: t.discount,
          vat: t.vat,
          total: t.total,
          couponCode: coupon?.code,
          paymentId: payment.id,
          stage: "received",
          history: [{ stage: "received", at: createdAt }],
          status: "active",
          messages: [],
          createdAt,
          dueAt: new Date(Date.now() + Math.max(days, 1) * 864e5).toISOString(),
        };
        const notice: Notice = {
          id: uid("n-"),
          userId: user.id,
          orderId: id,
          title: STAGE_TITLES.received,
          body: {
            en: `We've received order ${id} for ${svc.name.en}.`,
            ar: `استلمنا الطلب ${id} لخدمة ${svc.name.ar}.`,
          },
          createdAt,
          readBy: [],
        };
        set((st) => ({
          orderCounter: st.orderCounter + 1,
          orders: [order, ...st.orders],
          payments: [payment, ...st.payments],
          notices: [notice, ...st.notices],
          coupons: coupon
            ? st.coupons.map((c) => (c.id === coupon.id ? { ...c, uses: c.uses + 1 } : c))
            : st.coupons,
        }));
        return order;
      },

      setStage: (orderId, stage, note) => {
        const o = get().orders.find((x) => x.id === orderId);
        if (!o) return;
        const at = now();
        set((s) => ({
          orders: s.orders.map((x) =>
            x.id !== orderId
              ? x
              : {
                  ...x,
                  stage,
                  status: stage === "delivered" ? "completed" : x.status === "completed" ? "active" : x.status,
                  history: [
                    ...x.history.filter((h) => STAGES.indexOf(h.stage) < STAGES.indexOf(stage)),
                    { stage, at, note: note || undefined },
                  ],
                },
          ),
          notices: [
            {
              id: uid("n-"),
              userId: o.userId,
              orderId,
              title: STAGE_TITLES[stage],
              body: note ? { en: note, ar: note } : { en: `Order ${orderId}`, ar: `الطلب ${orderId}` },
              createdAt: at,
              readBy: [],
            },
            ...s.notices,
          ],
        }));
      },
      setOrderStatus: (orderId, status) =>
        set((s) => ({ orders: s.orders.map((x) => (x.id === orderId ? { ...x, status } : x)) })),
      addMessage: (orderId, from, text) => {
        const o = get().orders.find((x) => x.id === orderId);
        if (!o || !text.trim()) return;
        const at = now();
        set((s) => ({
          orders: s.orders.map((x) =>
            x.id === orderId
              ? { ...x, messages: [...x.messages, { id: uid("m-"), from, text: text.trim(), at }] }
              : x,
          ),
          notices:
            from === "team"
              ? [
                  {
                    id: uid("n-"),
                    userId: o.userId,
                    orderId,
                    title: { en: `New message on ${orderId}`, ar: `رسالة جديدة على ${orderId}` },
                    body: { en: text.trim().slice(0, 140), ar: text.trim().slice(0, 140) },
                    createdAt: at,
                    readBy: [],
                  },
                  ...s.notices,
                ]
              : s.notices,
        }));
      },
      setPaymentStatus: (paymentId, status) => {
        const p = get().payments.find((x) => x.id === paymentId);
        if (!p) return;
        const at = now();
        set((s) => ({
          payments: s.payments.map((x) =>
            x.id === paymentId ? { ...x, status, paidAt: status === "paid" ? at : x.paidAt } : x,
          ),
          notices:
            status === "paid" && p.status !== "paid"
              ? [
                  {
                    id: uid("n-"),
                    userId: p.userId,
                    orderId: p.orderId,
                    title: { en: "Payment confirmed", ar: "تم تأكيد الدفع" },
                    body: {
                      en: `We've confirmed your payment for ${p.orderId}. Work starts now.`,
                      ar: `تم تأكيد دفعتك للطلب ${p.orderId}. بدأنا العمل الآن.`,
                    },
                    createdAt: at,
                    readBy: [],
                  },
                  ...s.notices,
                ]
              : s.notices,
        }));
      },

      sendNotice: (n) =>
        set((s) => ({ notices: [{ ...n, id: uid("n-"), createdAt: now(), readBy: [] }, ...s.notices] })),
      deleteNotice: (id) => set((s) => ({ notices: s.notices.filter((n) => n.id !== id) })),
      markNoticesRead: (userId) =>
        set((s) => ({
          notices: s.notices.map((n) =>
            (n.userId === userId || n.userId === null) && !n.readBy.includes(userId)
              ? { ...n, readBy: [...n.readBy, userId] }
              : n,
          ),
        })),

      submitInquiry: (i) =>
        set((s) => ({
          inquiries: [{ ...i, id: uid("inq-"), createdAt: now(), handled: false }, ...s.inquiries],
        })),
      toggleInquiry: (id) =>
        set((s) => ({ inquiries: s.inquiries.map((x) => (x.id === id ? { ...x, handled: !x.handled } : x)) })),

      resetDemo: () => set({ ...initial(), locale: get().locale }),
    }),
    {
      name: "novix-store-v1",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      version: 3,
      migrate: (persisted, version) => {
        const s = persisted as Partial<State>;
        if (!s.services) return s as State & Actions;
        // v2 adds the platform-store services; keep the visitor's own edits and append what's new.
        if (version < 2) {
          const have = new Set(s.services.map((x) => x.id));
          s.services = [...s.services, ...seedServices.filter((x) => !have.has(x.id))];
        }
        // v3 reprices the platform-store packages.
        if (version < 3) {
          s.services = s.services.map((x) => {
            const seed = x.platform && seedServices.find((y) => y.id === x.id);
            if (!seed) return x;
            return { ...x, packages: x.packages.map((k) => ({ ...k, price: seed.packages.find((sp) => sp.id === k.id)?.price ?? k.price })) };
          });
        }
        return s as State & Actions;
      },
    },
  ),
);

export const useSessionUser = () =>
  useStore((s) => s.users.find((u) => u.id === s.sessionUserId) ?? null);
