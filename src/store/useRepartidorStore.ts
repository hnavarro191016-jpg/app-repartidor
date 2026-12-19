import { create } from "zustand";
import { persist } from "zustand/middleware";
import initialCatalog from "@/data/initialCatalog.json";

export type Product = {
  id: string;
  sku?: string;
  name: string;
  category: string;
  packageType: string;
  piecesPerPack: number;
  cost: number;
  price?: number;
  margin?: string;
  status?: string;
};

export type Operator = {
  id: string;
  name: string;
  phone?: string;
};

export type Branch = {
  id: string;
  name: string;
  operatorId: string;
  status?: string;
};

export type SaleRecord = {
  id: string;
  date: string; // YYYY-MM-DD
  branchId: string;
  operatorId: string;
  bills?: number; // Cantidad en billete
  coins?: number; // Cantidad en moneda
  amount: number; // Total = bills + coins
};

export type ExpenseCategory = "sueldo" | "gasolina" | "mantenimiento" | "otros";

export type ExpenseRecord = {
  id: string;
  date: string; // YYYY-MM-DD
  operatorId: string;
  category: ExpenseCategory;
  concept?: string;
  amount: number;
};

export type OrderItem = {
  productId: string;
  name: string;
  category: string;
  packageType: string;
  piecesPerPack: number;
  packCost: number;
  requestedPacks: number;
  requestedLoose: number;
  requestedTotalPieces: number;
  requestedCost: number;
  deliveredPacks: number;
  deliveredLoose: number;
  deliveredTotalPieces: number;
  deliveredCost: number;
  deliveryStatus: "pending" | "complete" | "partial" | "missing";
};

export type RepartidorOrder = {
  id: string;
  folio: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
  confirmedAt?: string;
  operatorId: string;
  operatorName: string;
  status: "pending" | "confirmed";
  items: OrderItem[];
  requestedTotalPacks: number;
  requestedTotalPieces: number;
  requestedTotalCost: number;
  deliveredTotalPacks: number;
  deliveredTotalPieces: number;
  deliveredTotalCost: number;
  notes?: string;
};

export type Contacts = {
  buyerPhone: string;
  bossPhone: string;
};

export type RepartidorAuthUser = {
  id: string;
  username: string;
  aliases?: string[];
  name: string;
  role: "admin" | "operator";
  operatorId: string;
};

export const REPARTIDOR_USERS: Array<RepartidorAuthUser & { password: string }> = [
  {
    id: "user_admin",
    username: "Administrador",
    aliases: ["admin"],
    name: "Administrador",
    role: "admin",
    operatorId: "z6kdezc30",
    password: "Anny1406",
  },
  {
    id: "user_hugo",
    username: "Hugo",
    aliases: ["HugoNavarro", "Hugo Navarro"],
    name: "Hugo Navarro",
    role: "operator",
    operatorId: "z6kdezc30",
    password: "Anny1406",
  },
  {
    id: "user_cesar",
    username: "Cesar",
    aliases: ["CesarAlanis", "Cesar Alanis"],
    name: "Cesar Alanis",
    role: "operator",
    operatorId: "op_cesar_alanis",
    password: "Cesar#742",
  },
  {
    id: "user_fede",
    username: "Fede",
    name: "Fede",
    role: "operator",
    operatorId: "op_fede",
    password: "Fede$819",
  },
  {
    id: "user_angel",
    username: "Angel",
    name: "Angel",
    role: "operator",
    operatorId: "op_angel",
    password: "Angel*536",
  },
];

const DEFAULT_OPERATORS: Operator[] =
  Array.isArray(initialCatalog.operators) && initialCatalog.operators.length > 0
    ? (initialCatalog.operators as Operator[])
    : [
        { id: "z6kdezc30", name: "Hugo Navarro", phone: "" },
        { id: "op_cesar_alanis", name: "Cesar Alanis", phone: "" },
        { id: "op_fede", name: "Fede", phone: "" },
        { id: "op_angel", name: "Angel", phone: "" },
      ];

interface RepartidorState {
  currentUser: RepartidorAuthUser | null;
  login: (username: string, password: string) => boolean;
  logout: () => void;

  products: Product[];
  operators: Operator[];
  branches: Branch[];
  orders: RepartidorOrder[];
  sales: SaleRecord[];
  expenses: ExpenseRecord[];
  contacts: Contacts;
  selectedOperatorId: string;
  ped006DateMigrated?: boolean;
  dec19ExpensesMovedToDec18?: boolean;
  dec19ExpensesRestoredToDec19?: boolean;
  dec19ExpensesFixedV2?: boolean;

  setSelectedOperatorId: (id: string) => void;
  setContacts: (contacts: Partial<Contacts>) => void;

  addProduct: (product: Omit<Product, "id">) => void;
  updateProduct: (id: string, data: Partial<Product>) => void;
  deleteProduct: (id: string) => void;

  addBranch: (branch: Omit<Branch, "id">) => Branch;
  deleteBranch: (id: string) => void;
  addOperator: (name: string) => void;

  createOrder: (order: Omit<RepartidorOrder, "id" | "folio">) => RepartidorOrder;
  confirmOrder: (orderId: string, confirmedItems: OrderItem[], options?: { date?: string; notes?: string }) => void;
  updateOrderDate: (orderId: string, newDate: string) => void;
  deleteOrder: (orderId: string) => void;

  addSale: (sale: Omit<SaleRecord, "id">) => void;
  updateSaleDate: (id: string, newDate: string) => void;
  deleteSale: (id: string) => void;

  addExpense: (expense: Omit<ExpenseRecord, "id">) => void;
  updateExpenseDate: (id: string, newDate: string) => void;
  deleteExpense: (id: string) => void;

  syncCatalog: (payload: { products?: Product[]; branches?: Branch[]; operators?: Operator[] }) => number;
}

export const useRepartidorStore = create<RepartidorState>()(
  persist(
    (set, get) => ({
      currentUser: null,
      login: (username, password) => {
        const cleanUser = username.trim().toLowerCase();
        const found = REPARTIDOR_USERS.find((u) => {
          const matchesName = u.username.toLowerCase() === cleanUser;
          const matchesAlias = (u.aliases || []).some((a) => a.toLowerCase() === cleanUser);
          return (matchesName || matchesAlias) && u.password === password;
        });
        if (!found) return false;
        const { password: _pwd, ...authUser } = found;
        set({
          currentUser: authUser,
          selectedOperatorId: authUser.operatorId,
        });
        return true;
      },
      logout: () => set({ currentUser: null }),

      products: (initialCatalog.products || []) as Product[],
      operators: DEFAULT_OPERATORS,
      branches: (initialCatalog.branches || []) as Branch[],
      orders: [],
      sales: [],
      expenses: [],
      contacts: { buyerPhone: "", bossPhone: "" },
      selectedOperatorId: DEFAULT_OPERATORS[0]?.id || "z6kdezc30",

      setSelectedOperatorId: (id) => set({ selectedOperatorId: id }),

      setContacts: (contacts) =>
        set((state) => ({
          contacts: { ...state.contacts, ...contacts },
        })),

      addProduct: (product) =>
        set((state) => ({
          products: [
            ...state.products,
            { ...product, id: Math.random().toString(36).slice(2, 11) },
          ],
        })),

      updateProduct: (id, data) =>
        set((state) => ({
          products: state.products.map((p) => (p.id === id ? { ...p, ...data } : p)),
        })),

      deleteProduct: (id) =>
        set((state) => ({
          products: state.products.filter((p) => p.id !== id),
        })),

      addBranch: (branch) => {
        const created: Branch = {
          ...branch,
          id: Math.random().toString(36).slice(2, 11),
        };
        set((state) => ({
          branches: [...state.branches, created],
        }));
        return created;
      },

      deleteBranch: (id) =>
        set((state) => ({
          branches: state.branches.filter((b) => b.id !== id),
        })),

      addOperator: (name) => {
        const trimmed = name.trim();
        if (!trimmed) return;
        const id = `op_${Math.random().toString(36).slice(2, 9)}`;
        set((state) => ({
          operators: [...state.operators, { id, name: trimmed, phone: "" }],
          selectedOperatorId: id,
        }));
      },

      createOrder: (order) => {
        const existing = get().orders;
        const folio = `PED-${String(existing.length + 1).padStart(3, "0")}`;
        const created: RepartidorOrder = {
          ...order,
          id: Math.random().toString(36).slice(2, 11),
          folio,
        };
        set({ orders: [created, ...existing] });
        return created;
      },

      confirmOrder: (orderId, confirmedItems, options) =>
        set((state) => ({
          orders: state.orders.map((o) => {
            if (o.id !== orderId) return o;
            return {
              ...o,
              date: options?.date && options.date.trim() ? options.date.trim() : o.date,
              status: "confirmed",
              confirmedAt: new Date().toISOString(),
              items: confirmedItems,
              deliveredTotalPacks: confirmedItems.reduce((s, i) => s + i.deliveredPacks, 0),
              deliveredTotalPieces: confirmedItems.reduce((s, i) => s + i.deliveredTotalPieces, 0),
              deliveredTotalCost: confirmedItems.reduce((s, i) => s + i.deliveredCost, 0),
              notes: options?.notes !== undefined ? options.notes : o.notes,
            };
          }),
        })),

      updateOrderDate: (orderId, newDate) =>
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId && newDate.trim() ? { ...o, date: newDate.trim() } : o
          ),
        })),

      deleteOrder: (orderId) =>
        set((state) => ({
          orders: state.orders.filter((o) => o.id !== orderId),
        })),

      addSale: (sale) =>
        set((state) => ({
          sales: [
            { ...sale, id: Math.random().toString(36).slice(2, 11) },
            ...state.sales,
          ],
        })),

      updateSaleDate: (id, newDate) =>
        set((state) => ({
          sales: state.sales.map((s) =>
            s.id === id && newDate.trim() ? { ...s, date: newDate.trim() } : s
          ),
        })),

      deleteSale: (id) =>
        set((state) => ({
          sales: state.sales.filter((s) => s.id !== id),
        })),

      addExpense: (expense) =>
        set((state) => ({
          expenses: [
            { ...expense, id: Math.random().toString(36).slice(2, 11) },
            ...(state.expenses || []),
          ],
        })),

      updateExpenseDate: (id, newDate) =>
        set((state) => ({
          expenses: (state.expenses || []).map((e) =>
            e.id === id && newDate.trim() ? { ...e, date: newDate.trim() } : e
          ),
        })),

      deleteExpense: (id) =>
        set((state) => ({
          expenses: (state.expenses || []).filter((e) => e.id !== id),
        })),

      syncCatalog: (payload) => {
        const state = get();
        const incomingProducts = payload.products || [];
        const incomingBranches = payload.branches || [];
        const incomingOps = payload.operators || [];

        const existingByName = new Map(
          state.products.map((p) => [p.name.toLowerCase(), p])
        );
        let updatedCount = 0;
        const mergedProducts = [...state.products];

        for (const inc of incomingProducts) {
          const existing = existingByName.get(inc.name.toLowerCase());
          if (!existing) {
            mergedProducts.push(inc);
            updatedCount++;
          } else if (existing.cost !== inc.cost || existing.piecesPerPack !== inc.piecesPerPack) {
            const idx = mergedProducts.findIndex((p) => p.id === existing.id);
            if (idx >= 0) {
              mergedProducts[idx] = { ...existing, cost: inc.cost, piecesPerPack: inc.piecesPerPack };
              updatedCount++;
            }
          }
        }

        const existingBranchNames = new Set(state.branches.map((b) => b.name.toLowerCase()));
        const mergedBranches = [...state.branches];
        for (const b of incomingBranches) {
          if (!existingBranchNames.has(b.name.toLowerCase())) {
            mergedBranches.push(b);
            existingBranchNames.add(b.name.toLowerCase());
          }
        }

        const existingOpIds = new Set(state.operators.map((o) => o.id));
        const mergedOps = [...state.operators];
        for (const op of incomingOps) {
          if (!existingOpIds.has(op.id)) {
            mergedOps.push(op);
            existingOpIds.add(op.id);
          }
        }

        set({
          products: mergedProducts,
          branches: mergedBranches,
          operators: mergedOps,
        });
        return updatedCount;
      },
    }),
    {
      name: "repartidor-app-db-v1",
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        const needsPed006 = !state.ped006DateMigrated;
        const needsExpFix = !state.dec19ExpensesFixedV2;
        if (!needsPed006 && !needsExpFix) return;

        setTimeout(() => {
          useRepartidorStore.setState((cur) => {
            let nextOrders = cur.orders || [];
            let nextExpenses = cur.expenses || [];

            if (needsPed006) {
              nextOrders = nextOrders.map((o) =>
                o.folio === "PED-006" && o.date === "2026-12-14"
                  ? { ...o, date: "2026-12-18" }
                  : o
              );
            }

            if (needsExpFix) {
              nextExpenses = nextExpenses.map((e) => {
                const clean = e.date.includes("T") ? e.date.split("T")[0] : e.date;
                return clean === "2026-12-18" ? { ...e, date: "2026-12-19" } : e;
              });
            }

            return {
              orders: nextOrders,
              expenses: nextExpenses,
              ped006DateMigrated: true,
              dec19ExpensesMovedToDec18: true,
              dec19ExpensesRestoredToDec19: true,
              dec19ExpensesFixedV2: true,
            };
          });
        }, 0);
      },
    }
  )
);
