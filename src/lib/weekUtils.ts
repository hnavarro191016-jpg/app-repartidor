import {
  Branch,
  ExpenseCategory,
  ExpenseRecord,
  RepartidorOrder,
  SaleRecord,
} from "@/store/useRepartidorStore";

export function toLocalYYYYMMDD(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export function getOffsetDateYYYYMMDD(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return toLocalYYYYMMDD(d);
}

export function parseLocalDate(dateStr: string): Date {
  const clean = dateStr.includes("T") ? dateStr.split("T")[0] : dateStr;
  const [y, m, day] = clean.split("-").map(Number);
  return new Date(y, (m || 1) - 1, day || 1, 12, 0, 0, 0);
}

/**
 * Devuelve el Sábado que inicia la semana (Sábado a Viernes) que contiene `input`.
 */
export function getWeekStartSaturday(input: Date | string): Date {
  const d = typeof input === "string" ? parseLocalDate(input) : new Date(input.getFullYear(), input.getMonth(), input.getDate(), 12, 0, 0, 0);
  const dow = d.getDay(); // 0=Dom, 1=Lun, ..., 6=Sáb
  const diffToSat = dow === 6 ? 0 : -(dow + 1);
  const sat = new Date(d);
  sat.setDate(d.getDate() + diffToSat);
  return sat;
}

export function shiftWeekSaturday(saturdayStr: string, deltaWeeks: number): string {
  const sat = parseLocalDate(saturdayStr);
  sat.setDate(sat.getDate() + deltaWeeks * 7);
  return toLocalYYYYMMDD(sat);
}

export type WeekDayColumn = {
  dateStr: string; // YYYY-MM-DD
  label: string; // SÁBADO, DOMINGO, LUNES...
  shortLabel: string; // Sáb, Dom, Lun...
  dayNum: string; // "12 dic"
  isSunday: boolean;
};

const DAY_NAMES = [
  { label: "SÁBADO", short: "Sáb", isSunday: false },
  { label: "DOMINGO", short: "Dom", isSunday: true },
  { label: "LUNES", short: "Lun", isSunday: false },
  { label: "MARTES", short: "Mar", isSunday: false },
  { label: "MIÉRCOLES", short: "Mié", isSunday: false },
  { label: "JUEVES", short: "Jue", isSunday: false },
  { label: "VIERNES", short: "Vie", isSunday: false },
];

export function getFullWeekDays(saturdayStr: string): WeekDayColumn[] {
  const sat = parseLocalDate(saturdayStr);
  return DAY_NAMES.map((info, offset) => {
    const d = new Date(sat);
    d.setDate(sat.getDate() + offset);
    return {
      dateStr: toLocalYYYYMMDD(d),
      label: info.label,
      shortLabel: info.short,
      dayNum: d.toLocaleDateString("es-MX", { day: "2-digit", month: "short" }).replace(".", ""),
      isSunday: info.isSunday,
    };
  });
}

export function formatWeekRangeLabel(saturdayStr: string): string {
  const sat = parseLocalDate(saturdayStr);
  const fri = new Date(sat);
  fri.setDate(sat.getDate() + 6);
  const opts: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short" };
  const s = sat.toLocaleDateString("es-MX", opts).replace(".", "");
  const e = fri.toLocaleDateString("es-MX", opts).replace(".", "");
  return `${s} – ${e} ${fri.getFullYear()}`;
}

export type BranchWeeklyRow = {
  branchId: string;
  branchName: string;
  billsByDate: Record<string, number>;
  coinsByDate: Record<string, number>;
  totalByDate: Record<string, number>;
  weeklyBills: number;
  weeklyCoins: number;
  weeklyTotal: number;
};

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  sueldo: "Sueldo Operador",
  gasolina: "Gasolina",
  mantenimiento: "Mantenimiento (Mtto)",
  otros: "Otros Gastos",
};

export type WeeklyControlData = {
  saturdayStr: string;
  weekLabel: string;
  operatorName: string;
  days: WeekDayColumn[]; // Sáb, (Dom si hay movimiento), Lun, Mar, Mié, Jue, Vie
  branchRows: BranchWeeklyRow[];
  dailySalesTotals: Record<string, number>;
  dailyBillsTotals: Record<string, number>;
  dailyCoinsTotals: Record<string, number>;
  weeklySalesTotal: number;
  weeklyBillsTotal: number;
  weeklyCoinsTotal: number;
  dailyOrdersTotals: Record<string, number>;
  weeklyOrdersTotal: number;
  weeklyRequestedOrdersTotal: number;
  confirmedOrdersCount: number;
  pendingOrdersCount: number;
  grossProfit: number;
  grossMarginPercent: number;
  expensesByCategory: Record<ExpenseCategory, number>;
  weekExpenses: ExpenseRecord[];
  totalExpenses: number;
  netProfitAfterExpenses: number;
  netMarginPercent: number;
  salesByBranchSummary: Array<{ name: string; total: number; bills: number; coins: number }>;
};

export function buildWeeklyControlData(params: {
  saturdayStr: string;
  operatorId: string;
  operatorName: string;
  branches: Branch[];
  sales: SaleRecord[];
  orders: RepartidorOrder[];
  expenses: ExpenseRecord[];
}): WeeklyControlData {
  const { saturdayStr, operatorId, operatorName, branches, sales, orders, expenses } = params;
  const all7Days = getFullWeekDays(saturdayStr);
  const weekDateSet = new Set(all7Days.map((d) => d.dateStr));
  const sundayStr = all7Days[1].dateStr;

  const weekSales = sales.filter((s) => {
    const cleanDate = s.date.includes("T") ? s.date.split("T")[0] : s.date;
    return s.operatorId === operatorId && weekDateSet.has(cleanDate);
  });

  const weekOrders = orders.filter((o) => {
    const cleanDate = o.date.includes("T") ? o.date.split("T")[0] : o.date;
    return o.operatorId === operatorId && weekDateSet.has(cleanDate);
  });

  const weekConfirmedOrders = weekOrders.filter((o) => o.status === "confirmed");
  const weekPendingOrders = weekOrders.filter((o) => o.status === "pending");

  const weekExpenses = (expenses || []).filter((e) => {
    const cleanDate = e.date.includes("T") ? e.date.split("T")[0] : e.date;
    return e.operatorId === operatorId && weekDateSet.has(cleanDate);
  });

  // Incluir domingo solo si hay ventas o pedidos ese domingo (para igualar el Excel Sáb-Lun-Mar-Mié-Jue-Vie)
  const hasSundayActivity =
    weekSales.some((s) => (s.date.includes("T") ? s.date.split("T")[0] : s.date) === sundayStr) ||
    weekConfirmedOrders.some((o) => (o.date.includes("T") ? o.date.split("T")[0] : o.date) === sundayStr);

  const days = hasSundayActivity ? all7Days : all7Days.filter((d) => !d.isSunday);

  // Sucursales a mostrar: las del operador + cualquiera en la que haya vendido esta semana
  const opBranches = branches.filter((b) => (b.operatorId || "z6kdezc30") === operatorId);
  const branchMap = new Map<string, Branch>();
  opBranches.forEach((b) => branchMap.set(b.id, b));
  weekSales.forEach((s) => {
    if (!branchMap.has(s.branchId)) {
      const found = branches.find((b) => b.id === s.branchId);
      branchMap.set(
        s.branchId,
        found || { id: s.branchId, name: "Sucursal", operatorId }
      );
    }
  });

  const branchRows: BranchWeeklyRow[] = Array.from(branchMap.values()).map((branch) => {
    const billsByDate: Record<string, number> = {};
    const coinsByDate: Record<string, number> = {};
    const totalByDate: Record<string, number> = {};
    days.forEach((d) => {
      billsByDate[d.dateStr] = 0;
      coinsByDate[d.dateStr] = 0;
      totalByDate[d.dateStr] = 0;
    });

    weekSales
      .filter((s) => s.branchId === branch.id)
      .forEach((s) => {
        const dKey = s.date.includes("T") ? s.date.split("T")[0] : s.date;
        const bills = s.bills !== undefined ? Number(s.bills) : Number(s.amount || 0);
        const coins = s.coins !== undefined ? Number(s.coins) : 0;
        const total = Number(s.amount || bills + coins);
        billsByDate[dKey] = (billsByDate[dKey] || 0) + bills;
        coinsByDate[dKey] = (coinsByDate[dKey] || 0) + coins;
        totalByDate[dKey] = (totalByDate[dKey] || 0) + total;
      });

    const weeklyBills = Object.values(billsByDate).reduce((a, b) => a + b, 0);
    const weeklyCoins = Object.values(coinsByDate).reduce((a, b) => a + b, 0);
    const weeklyTotal = Object.values(totalByDate).reduce((a, b) => a + b, 0);

    return {
      branchId: branch.id,
      branchName: branch.name,
      billsByDate,
      coinsByDate,
      totalByDate,
      weeklyBills,
      weeklyCoins,
      weeklyTotal,
    };
  });

  const dailySalesTotals: Record<string, number> = {};
  const dailyBillsTotals: Record<string, number> = {};
  const dailyCoinsTotals: Record<string, number> = {};
  const dailyOrdersTotals: Record<string, number> = {};

  days.forEach((d) => {
    dailySalesTotals[d.dateStr] = branchRows.reduce((s, r) => s + (r.totalByDate[d.dateStr] || 0), 0);
    dailyBillsTotals[d.dateStr] = branchRows.reduce((s, r) => s + (r.billsByDate[d.dateStr] || 0), 0);
    dailyCoinsTotals[d.dateStr] = branchRows.reduce((s, r) => s + (r.coinsByDate[d.dateStr] || 0), 0);
    dailyOrdersTotals[d.dateStr] = weekConfirmedOrders
      .filter((o) => (o.date.includes("T") ? o.date.split("T")[0] : o.date) === d.dateStr)
      .reduce((s, o) => s + o.deliveredTotalCost, 0);
  });

  const weeklySalesTotal = branchRows.reduce((s, r) => s + r.weeklyTotal, 0);
  const weeklyBillsTotal = branchRows.reduce((s, r) => s + r.weeklyBills, 0);
  const weeklyCoinsTotal = branchRows.reduce((s, r) => s + r.weeklyCoins, 0);

  const weeklyOrdersTotal = weekConfirmedOrders.reduce((s, o) => s + o.deliveredTotalCost, 0);
  const weeklyRequestedOrdersTotal = weekConfirmedOrders.reduce((s, o) => s + o.requestedTotalCost, 0);

  const grossProfit = weeklySalesTotal - weeklyOrdersTotal;
  const grossMarginPercent = weeklySalesTotal > 0 ? (grossProfit / weeklySalesTotal) * 100 : 0;

  const expensesByCategory: Record<ExpenseCategory, number> = {
    sueldo: 0,
    gasolina: 0,
    mantenimiento: 0,
    otros: 0,
  };
  weekExpenses.forEach((e) => {
    expensesByCategory[e.category] = (expensesByCategory[e.category] || 0) + Number(e.amount || 0);
  });
  const totalExpenses = Object.values(expensesByCategory).reduce((a, b) => a + b, 0);
  const netProfitAfterExpenses = grossProfit - totalExpenses;
  const netMarginPercent = weeklySalesTotal > 0 ? (netProfitAfterExpenses / weeklySalesTotal) * 100 : 0;

  const salesByBranchSummary = branchRows
    .filter((r) => r.weeklyTotal > 0)
    .map((r) => ({
      name: r.branchName,
      total: r.weeklyTotal,
      bills: r.weeklyBills,
      coins: r.weeklyCoins,
    }))
    .sort((a, b) => b.total - a.total);

  return {
    saturdayStr,
    weekLabel: formatWeekRangeLabel(saturdayStr),
    operatorName,
    days,
    branchRows,
    dailySalesTotals,
    dailyBillsTotals,
    dailyCoinsTotals,
    weeklySalesTotal,
    weeklyBillsTotal,
    weeklyCoinsTotal,
    dailyOrdersTotals,
    weeklyOrdersTotal,
    weeklyRequestedOrdersTotal,
    confirmedOrdersCount: weekConfirmedOrders.length,
    pendingOrdersCount: weekPendingOrders.length,
    grossProfit,
    grossMarginPercent,
    expensesByCategory,
    weekExpenses,
    totalExpenses,
    netProfitAfterExpenses,
    netMarginPercent,
    salesByBranchSummary,
  };
}
