"use client";

import { useState, useEffect, useMemo } from "react";
import {
  ShoppingCart,
  ClipboardCheck,
  DollarSign,
  BarChart3,
  Settings,
  Search,
  Plus,
  Minus,
  Send,
  Copy,
  Check,
  Trash2,
  Store,
  User,
  Download,
  Share2,
  AlertCircle,
  CheckCircle2,
  Clock,
  Package,
  Calendar,
  X,
  RotateCcw,
  SlidersHorizontal,
  Banknote,
  Coins,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  LogOut,
  Shield,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  LabelList,
} from "recharts";
import {
  useRepartidorStore,
  RepartidorOrder,
  OrderItem,
} from "@/store/useRepartidorStore";
import {
  formatCurrency,
  buildWhatsAppUrl,
  buildOrderWhatsAppMessage,
  buildDeliveryConfirmationMessage,
  buildWeeklyBossWhatsAppMessage,
} from "@/lib/whatsapp";
import {
  generateWeeklyControlImageBlob,
  exportWeeklyControlCSV,
} from "@/lib/reportCanvas";
import {
  toLocalYYYYMMDD,
  getOffsetDateYYYYMMDD,
  getWeekStartSaturday,
  shiftWeekSaturday,
  formatWeekRangeLabel,
  buildWeeklyControlData,
} from "@/lib/weekUtils";
import { OrderConfirmSheet } from "@/components/OrderConfirmSheet";
import { CatalogModal } from "@/components/CatalogModal";
import { WeeklyControlTable } from "@/components/WeeklyControlTable";
import { ExpensesSection } from "@/components/ExpensesSection";
import { LoginScreen } from "@/components/LoginScreen";

type ActiveTab = "pedido" | "confirmar" | "ventas" | "reporte";

function getLocalTodayYYYYMMDD(): string {
  return toLocalYYYYMMDD(new Date());
}

export default function AppRepartidorPage() {
  const {
    currentUser,
    logout,
    products,
    branches,
    operators,
    orders,
    sales,
    expenses,
    contacts,
    selectedOperatorId,
    setSelectedOperatorId,
    createOrder,
    confirmOrder,
    updateOrderDate,
    deleteOrder,
    addSale,
    updateSaleDate,
    deleteSale,
    addExpense,
    updateExpenseDate,
    deleteExpense,
    addBranch,
  } = useRepartidorStore();

  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>("pedido");
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [confirmingOrder, setConfirmingOrder] = useState<RepartidorOrder | null>(null);
  const [toast, setToast] = useState<string>("");

  const [draftCart, setDraftCart] = useState<Record<string, { packs: number; loose: number }>>({});
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Todas");
  const [showOnlySelected, setShowOnlySelected] = useState(false);
  const [orderDate, setOrderDate] = useState(getLocalTodayYYYYMMDD);
  const [orderNotes, setOrderNotes] = useState("");
  const [expandedLooseId, setExpandedLooseId] = useState<string | null>(null);
  const [copiedOrder, setCopiedOrder] = useState(false);

  const [saleDate, setSaleDate] = useState(getLocalTodayYYYYMMDD);
  const [saleBranchId, setSaleBranchId] = useState("");
  const [saleBills, setSaleBills] = useState("");
  const [saleCoins, setSaleCoins] = useState("");
  const [showAllBranches, setShowAllBranches] = useState(false);
  const [showQuickBranchForm, setShowQuickBranchForm] = useState(false);
  const [quickBranchName, setQuickBranchName] = useState("");
  const [editingSaleId, setEditingSaleId] = useState<string | null>(null);
  const [editingSaleDateVal, setEditingSaleDateVal] = useState("");

  const handleQuickAddBranch = () => {
    const trimmed = quickBranchName.trim();
    if (!trimmed) return;
    const created = addBranch({
      name: trimmed,
      operatorId: activeOperator.id,
      status: "Activo",
    });
    setSaleBranchId(created.id);
    setQuickBranchName("");
    setShowQuickBranchForm(false);
    showToast(`Sucursal "${created.name}" agregada y seleccionada.`);
  };

  const currentWeekSat = useMemo(() => toLocalYYYYMMDD(getWeekStartSaturday(new Date())), []);
  const [selectedWeekSat, setSelectedWeekSat] = useState<string>(() =>
    toLocalYYYYMMDD(getWeekStartSaturday(new Date()))
  );
  const [exportingImage, setExportingImage] = useState(false);
  const [inlineDiscarded, setInlineDiscarded] = useState<Record<string, Record<string, boolean>>>({});

  const toggleInlineDiscard = (orderId: string, productId: string) => {
    setInlineDiscarded((prev) => {
      const orderMap = prev[orderId] || {};
      return {
        ...prev,
        [orderId]: {
          ...orderMap,
          [productId]: !orderMap[productId],
        },
      };
    });
  };

  const handleQuickConfirmOrder = (order: RepartidorOrder) => {
    const discardedMap = inlineDiscarded[order.id] || {};
    const confirmedItems: OrderItem[] = order.items.map((item) => {
      if (discardedMap[item.productId]) {
        return {
          ...item,
          deliveredPacks: 0,
          deliveredLoose: 0,
          deliveredTotalPieces: 0,
          deliveredCost: 0,
          deliveryStatus: "missing",
        };
      }
      return {
        ...item,
        deliveredPacks: item.requestedPacks,
        deliveredLoose: item.requestedLoose,
        deliveredTotalPieces: item.requestedTotalPieces,
        deliveredCost: item.requestedCost,
        deliveryStatus: "complete",
      };
    });
    confirmOrder(order.id, confirmedItems);
    setInlineDiscarded((prev) => {
      const copy = { ...prev };
      delete copy[order.id];
      return copy;
    });
    const discardedCount = confirmedItems.filter((i) => i.deliveryStatus === "missing").length;
    showToast(
      discardedCount > 0
        ? `Pedido ${order.folio} confirmado (${discardedCount} producto(s) descartado(s)).`
        : `Pedido ${order.folio} confirmado completo.`
    );
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const isAdmin = currentUser?.role === "admin";
  const effectiveOperatorId = isAdmin
    ? selectedOperatorId
    : currentUser?.operatorId || "z6kdezc30";

  const activeOperator =
    operators.find((o) => o.id === effectiveOperatorId) ||
    operators[0] || { id: effectiveOperatorId, name: currentUser?.name || "Hugo Navarro", phone: "" };

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    products.forEach((p) => {
      const raw = (p.category || "").trim();
      if (!raw) return;
      const key = raw.toLowerCase();
      if (!map.has(key)) {
        map.set(key, raw.charAt(0).toUpperCase() + raw.slice(1));
      }
    });
    return ["Todas", ...Array.from(map.values()).sort()];
  }, [products]);

  const updateDraft = (productId: string, field: "packs" | "loose", delta: number) => {
    setDraftCart((prev) => {
      const cur = prev[productId] || { packs: 0, loose: 0 };
      const nextPacks = field === "packs" ? Math.max(0, cur.packs + delta) : cur.packs;
      const nextLoose = field === "loose" ? Math.max(0, cur.loose + delta) : cur.loose;
      if (nextPacks === 0 && nextLoose === 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: { packs: nextPacks, loose: nextLoose } };
    });
  };

  const draftItems: OrderItem[] = useMemo(() => {
    const list: OrderItem[] = [];
    Object.entries(draftCart).forEach(([productId, qty]) => {
      const product = products.find((p) => p.id === productId);
      if (!product) return;
      const piecesPerPack = Math.max(1, product.piecesPerPack || 1);
      const totalPieces = qty.packs * piecesPerPack + qty.loose;
      if (totalPieces <= 0) return;
      const costPerPiece = product.cost / piecesPerPack;
      const totalCost = qty.packs * product.cost + qty.loose * costPerPiece;
      list.push({
        productId: product.id,
        name: product.name,
        category: product.category || "General",
        packageType: product.packageType || "Paquete",
        piecesPerPack,
        packCost: product.cost,
        requestedPacks: qty.packs,
        requestedLoose: qty.loose,
        requestedTotalPieces: totalPieces,
        requestedCost: totalCost,
        deliveredPacks: 0,
        deliveredLoose: 0,
        deliveredTotalPieces: 0,
        deliveredCost: 0,
        deliveryStatus: "pending",
      });
    });
    return list;
  }, [draftCart, products]);

  const draftTotalPacks = draftItems.reduce((s, i) => s + i.requestedPacks, 0);
  const draftTotalPieces = draftItems.reduce((s, i) => s + i.requestedTotalPieces, 0);
  const draftTotalCost = draftItems.reduce((s, i) => s + i.requestedCost, 0);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (p.status && p.status !== "Activo") return false;
      const matchSearch =
        !searchTerm.trim() ||
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.category.toLowerCase().includes(searchTerm.toLowerCase());
      const matchCat =
        selectedCategory === "Todas" ||
        (p.category || "").trim().toLowerCase() === selectedCategory.toLowerCase();
      const matchSelected = !showOnlySelected || Boolean(draftCart[p.id]);
      return matchSearch && matchCat && matchSelected;
    });
  }, [products, searchTerm, selectedCategory, showOnlySelected, draftCart]);

  const handleSaveAndSendOrder = (openWhatsApp: boolean) => {
    if (draftItems.length === 0) return;

    const created = createOrder({
      date: orderDate,
      createdAt: new Date().toISOString(),
      operatorId: activeOperator.id,
      operatorName: activeOperator.name,
      status: "pending",
      items: draftItems,
      requestedTotalPacks: draftTotalPacks,
      requestedTotalPieces: draftTotalPieces,
      requestedTotalCost: draftTotalCost,
      deliveredTotalPacks: 0,
      deliveredTotalPieces: 0,
      deliveredTotalCost: 0,
      notes: orderNotes.trim() || undefined,
    });

    const msg = buildOrderWhatsAppMessage(created);
    if (openWhatsApp) {
      window.open(buildWhatsAppUrl(contacts.buyerPhone || "", msg), "_blank");
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(msg).catch(() => {});
      setCopiedOrder(true);
      setTimeout(() => setCopiedOrder(false), 2000);
    }

    setDraftCart({});
    setOrderNotes("");
    setShowOnlySelected(false);
    setActiveTab("confirmar");
    showToast(`Pedido ${created.folio} guardado. Confírmalo cuando te lo entreguen.`);
  };

  const myOrders = useMemo(
    () =>
      orders
        .filter((o) => o.operatorId === activeOperator.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [orders, activeOperator.id]
  );

  const pendingOrders = myOrders.filter((o) => o.status === "pending");
  const confirmedOrders = myOrders.filter((o) => o.status === "confirmed");

  const myBranches = useMemo(
    () => branches.filter((b) => (b.operatorId || "z6kdezc30") === activeOperator.id),
    [branches, activeOperator.id]
  );
  const selectableBranches = isAdmin && showAllBranches ? branches : myBranches;

  const mySales = useMemo(() => {
    return sales
      .filter((s) => s.operatorId === activeOperator.id)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [sales, activeOperator.id]);

  const myExpenses = useMemo(() => {
    return (expenses || [])
      .filter((e) => e.operatorId === activeOperator.id)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [expenses, activeOperator.id]);

  const parsedBills = Math.max(0, parseFloat(saleBills) || 0);
  const parsedCoins = Math.max(0, parseFloat(saleCoins) || 0);
  const parsedSaleTotal = parsedBills + parsedCoins;

  const handleSaveSale = () => {
    if (!saleBranchId || parsedSaleTotal <= 0) return;
    addSale({
      date: saleDate,
      branchId: saleBranchId,
      operatorId: activeOperator.id,
      bills: parsedBills,
      coins: parsedCoins,
      amount: parsedSaleTotal,
    });
    const bName = branches.find((b) => b.id === saleBranchId)?.name || "Sucursal";
    setSaleBills("");
    setSaleCoins("");
    showToast(
      `Venta de ${formatCurrency(parsedSaleTotal)} (Bill: ${formatCurrency(parsedBills)} · Mon: ${formatCurrency(parsedCoins)}) guardada en ${bName}.`
    );
  };

  // Control Semanal exacto (Sábado a Viernes) para la semana elegida
  const weeklyControl = useMemo(
    () =>
      buildWeeklyControlData({
        saturdayStr: selectedWeekSat,
        operatorId: activeOperator.id,
        operatorName: activeOperator.name,
        branches,
        sales,
        orders,
        expenses: expenses || [],
      }),
    [selectedWeekSat, activeOperator.id, activeOperator.name, branches, sales, orders, expenses]
  );

  // Totales rápidos para pestaña Ventas (Hoy y Semana actual)
  const todayStr = getLocalTodayYYYYMMDD();
  const todaySalesTotal = mySales
    .filter((c) => (c.date.includes("T") ? c.date.split("T")[0] : c.date) === todayStr)
    .reduce((s, c) => s + c.amount, 0);

  const currentWeekControl = useMemo(
    () =>
      buildWeeklyControlData({
        saturdayStr: currentWeekSat,
        operatorId: activeOperator.id,
        operatorName: activeOperator.name,
        branches,
        sales,
        orders,
        expenses: expenses || [],
      }),
    [currentWeekSat, activeOperator.id, activeOperator.name, branches, sales, orders, expenses]
  );

  const balanceChartData = [
    { name: "Ventas", monto: Number(weeklyControl.weeklySalesTotal.toFixed(2)), color: "#10B981" },
    { name: "Pedido Real", monto: Number(weeklyControl.weeklyOrdersTotal.toFixed(2)), color: "#F59E0B" },
    { name: "Gastos", monto: Number(weeklyControl.totalExpenses.toFixed(2)), color: "#E11D48" },
    {
      name: weeklyControl.netProfitAfterExpenses >= 0 ? "Utilidad Neta" : "Déficit",
      monto: Number(Math.abs(weeklyControl.netProfitAfterExpenses).toFixed(2)),
      color: weeklyControl.netProfitAfterExpenses >= 0 ? "#0052FF" : "#EF4444",
    },
  ];

  const handleSendReportToBoss = () => {
    const msg = buildWeeklyBossWhatsAppMessage(weeklyControl);
    window.open(buildWhatsAppUrl(contacts.bossPhone || "", msg), "_blank");
  };

  const handleShareOrDownloadDiagram = async () => {
    setExportingImage(true);
    try {
      const blob = await generateWeeklyControlImageBlob(weeklyControl);
      if (!blob) {
        showToast("No se pudo generar la imagen del control semanal.");
        return;
      }
      const safeOp = activeOperator.name.replace(/\s+/g, "_");
      const filename = `Control_Semanal_${safeOp}_${weeklyControl.saturdayStr}.png`;
      const file = new File([blob], filename, { type: "image/png" });

      if (
        typeof navigator !== "undefined" &&
        navigator.share &&
        navigator.canShare &&
        navigator.canShare({ files: [file] })
      ) {
        try {
          await navigator.share({
            title: `Control Semanal ${activeOperator.name}`,
            text: buildWeeklyBossWhatsAppMessage(weeklyControl),
            files: [file],
          });
          showToast("Control semanal compartido.");
          return;
        } catch {
          // fallback a descarga
        }
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast("Imagen del Control Semanal descargada. ¡Ya puedes enviarla por WhatsApp!");
    } finally {
      setExportingImage(false);
    }
  };

  if (!mounted) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-slate-900 text-slate-300 font-semibold">
        Cargando App Repartidor...
      </div>
    );
  }

  if (!currentUser) {
    return <LoginScreen />;
  }

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-slate-50 pb-32">
      {/* Header */}
      <header
        className="sticky top-0 z-30 bg-slate-900 text-white shadow-md"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <div className="max-w-2xl mx-auto px-3 sm:px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-primary flex items-center justify-center font-black text-white shadow-sm shrink-0">
              <Package className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-blue-300 leading-none flex items-center gap-1">
                {isAdmin ? (
                  <>
                    <Shield className="w-3 h-3 text-emerald-400" /> Admin · Viendo Ruta
                  </>
                ) : (
                  "App Repartidor"
                )}
              </p>
              <div className="flex items-center gap-1 mt-0.5">
                <User className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                {isAdmin ? (
                  <select
                    aria-label="Seleccionar repartidor"
                    value={activeOperator.id}
                    onChange={(e) => {
                      setSelectedOperatorId(e.target.value);
                      setSaleBranchId("");
                    }}
                    className="bg-transparent text-white font-bold text-sm focus:outline-none cursor-pointer truncate max-w-[140px] sm:max-w-none pr-1"
                  >
                    {operators.map((op) => (
                      <option key={op.id} value={op.id} className="text-slate-900">
                        {op.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-white font-bold text-sm truncate max-w-[150px] sm:max-w-none">
                    {activeOperator.name}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setCatalogOpen(true)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors cursor-pointer"
              title="Catálogo y WhatsApp"
            >
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">Catálogo</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (confirm("¿Cerrar sesión?")) {
                  logout();
                }
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-xs font-semibold text-red-200 transition-colors cursor-pointer"
              title="Cerrar sesión"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div
          className="fixed left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-md"
          style={{ top: "calc(env(safe-area-inset-top) + 4.5rem)" }}
        >
          <div className="bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-xl border border-slate-700 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toast}</span>
          </div>
        </div>
      )}

      {/* Contenido */}
      <main className={`${activeTab === "reporte" ? "max-w-4xl" : "max-w-2xl"} mx-auto px-3 sm:px-4 pt-4 transition-all`}>
        {/* ================= TAB 1: PEDIDO ================= */}
        {activeTab === "pedido" && (
          <div className="space-y-3 pb-24">
            <div className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <h1 className="text-lg font-black text-slate-900">Armar Pedido</h1>
                  <p className="text-xs text-slate-500">
                    Calcula tu pedido y mándalo por WhatsApp al comprador.
                  </p>
                </div>
                <input
                  type="date"
                  value={orderDate}
                  onChange={(e) => setOrderDate(e.target.value)}
                  className="w-full sm:w-36 h-9 px-2.5 rounded-lg text-sm sm:text-xs bg-slate-50 border border-slate-200 font-semibold"
                />
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  placeholder="Buscar producto (Coca, Sabritas, Galletas...)"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 h-10 rounded-lg bg-slate-50 border border-slate-200 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {draftItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowOnlySelected((v) => !v)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-colors cursor-pointer ${
                      showOnlySelected
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-emerald-50 text-emerald-700 border-emerald-200"
                    }`}
                  >
                    Seleccionados ({draftItems.length})
                  </button>
                )}
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat);
                      setShowOnlySelected(false);
                    }}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                      selectedCategory === cat && !showOnlySelected
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-600 border-slate-200"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {draftItems.length > 0 && (
              <div className="bg-white rounded-xl px-3 py-2 border border-slate-200">
                <input
                  placeholder="Nota opcional para el comprador (ej. urgentes para mañana)..."
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  className="w-full h-8 text-xs focus:outline-none"
                />
              </div>
            )}

            <div className="space-y-2">
              {filteredProducts.map((product) => {
                const qty = draftCart[product.id] || { packs: 0, loose: 0 };
                const pcsPerPack = Math.max(1, product.piecesPerPack || 1);
                const totalPcs = qty.packs * pcsPerPack + qty.loose;
                const subtotal = qty.packs * product.cost + qty.loose * (product.cost / pcsPerPack);
                const isSelected = totalPcs > 0;
                const showLoose = expandedLooseId === product.id || qty.loose > 0;

                return (
                  <div
                    key={product.id}
                    className={`rounded-xl border p-3 transition-all ${
                      isSelected ? "bg-blue-50/60 border-primary/40 shadow-xs" : "bg-white border-slate-200"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-slate-900 text-sm leading-tight truncate">
                          {product.name}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {product.packageType || "Paq"} ({pcsPerPack} pz) ·{" "}
                          <span className="font-bold text-slate-700">{formatCurrency(product.cost)}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateDraft(product.id, "packs", -1)}
                          disabled={qty.packs === 0}
                          className="w-9 h-9 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 flex items-center justify-center text-slate-800 font-bold cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <div className="w-9 text-center">
                          <span className="text-base font-black text-slate-900">{qty.packs}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => updateDraft(product.id, "packs", 1)}
                          className="w-9 h-9 rounded-lg bg-primary hover:bg-primary/90 text-white flex items-center justify-center font-bold shadow-xs cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[11px]">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedLooseId(showLoose && qty.loose === 0 ? null : product.id)
                        }
                        className="text-primary font-semibold hover:underline cursor-pointer"
                      >
                        {showLoose ? "Piezas sueltas:" : "+ Agregar piezas sueltas"}
                      </button>
                      {isSelected && (
                        <span className="font-black text-primary">
                          {totalPcs} pz · {formatCurrency(subtotal)}
                        </span>
                      )}
                    </div>

                    {showLoose && (
                      <div className="mt-2 pt-2 border-t border-slate-200/70 flex items-center justify-between">
                        <span className="text-xs text-slate-600 font-medium">
                          Piezas sueltas ({formatCurrency(product.cost / pcsPerPack)} c/u)
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateDraft(product.id, "loose", -1)}
                            disabled={qty.loose === 0}
                            className="w-7 h-7 rounded-md bg-slate-100 hover:bg-slate-200 disabled:opacity-40 flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center text-sm font-bold">{qty.loose}</span>
                          <button
                            type="button"
                            onClick={() => updateDraft(product.id, "loose", 1)}
                            className="w-7 h-7 rounded-md bg-slate-800 text-white flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {draftItems.length > 0 && (
              <div
                className="fixed left-0 right-0 z-20 px-3 pb-2 pointer-events-none"
                style={{ bottom: "calc(4rem + env(safe-area-inset-bottom))" }}
              >
                <div className="max-w-2xl mx-auto bg-slate-900 text-white rounded-2xl p-3 shadow-2xl border border-slate-700 pointer-events-auto space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[11px] text-slate-300 font-medium">
                        {draftItems.length} prod · {draftTotalPacks} paq · {draftTotalPieces} pz
                      </p>
                      <p className="text-lg font-black text-emerald-400 leading-tight">
                        Estimado: {formatCurrency(draftTotalCost)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDraftCart({})}
                      className="text-xs text-slate-400 hover:text-red-400 font-semibold px-2 py-1 cursor-pointer"
                    >
                      Limpiar
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleSaveAndSendOrder(true)}
                      className="flex-1 h-11 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Send className="w-4 h-4" /> Enviar Pedido por WhatsApp
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveAndSendOrder(false)}
                      className="h-11 px-3.5 rounded-xl bg-slate-800 border border-slate-600 text-white hover:bg-slate-700 flex items-center justify-center cursor-pointer"
                      title="Guardar y copiar lista"
                    >
                      {copiedOrder ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 2: CONFIRMAR ENTREGA ================= */}
        {activeTab === "confirmar" && (
          <div className="space-y-4">
            <div>
              <h1 className="text-lg font-black text-slate-900">Confirmar Entregas</h1>
              <p className="text-xs text-slate-500">
                Marca qué te entregaron y qué faltó para calcular el costo real exacto.
              </p>
            </div>

            <div className="space-y-2.5">
              <h2 className="text-xs font-black uppercase tracking-wider text-amber-700 flex items-center gap-1.5">
                <Clock className="w-4 h-4" /> Pendientes de Confirmar ({pendingOrders.length})
              </h2>

              {pendingOrders.length === 0 ? (
                <div className="bg-white rounded-2xl p-6 text-center border border-dashed border-slate-300 space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                  <p className="text-sm font-bold text-slate-700">No tienes pedidos pendientes</p>
                  <p className="text-xs text-slate-500">
                    Cuando envíes un pedido desde la pestaña &quot;Pedido&quot;, aparecerá aquí para confirmar cuando te lo entreguen.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("pedido")}
                    className="inline-flex items-center px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-bold mt-1 cursor-pointer"
                  >
                    + Hacer Nuevo Pedido
                  </button>
                </div>
              ) : (
                pendingOrders.map((order) => {
                  const discardedMap = inlineDiscarded[order.id] || {};
                  const discardedCount = order.items.filter((i) => discardedMap[i.productId]).length;
                  const liveRealTotal = order.items.reduce(
                    (sum, i) => sum + (discardedMap[i.productId] ? 0 : i.requestedCost),
                    0
                  );
                  const liveRealPieces = order.items.reduce(
                    (sum, i) => sum + (discardedMap[i.productId] ? 0 : i.requestedTotalPieces),
                    0
                  );
                  const missingAmount = Math.max(0, order.requestedTotalCost - liveRealTotal);

                  return (
                    <div
                      key={order.id}
                      className="bg-white rounded-2xl p-4 border-2 border-amber-300 shadow-xs space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 uppercase">
                            Esperando Entrega · {order.folio}
                          </span>
                          <p className="text-sm font-bold text-slate-900 mt-1">
                            {order.date} · {order.items.length - discardedCount}/{order.items.length} productos ({liveRealPieces} pz)
                          </p>
                          {order.notes && (
                            <p className="text-xs text-slate-500 mt-0.5 italic">&quot;{order.notes}&quot;</p>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-[10px] uppercase font-bold text-slate-400">
                            {discardedCount > 0 ? "Total Real" : "Estimado"}
                          </p>
                          {discardedCount > 0 && (
                            <p className="text-[11px] text-slate-400 line-through">
                              {formatCurrency(order.requestedTotalCost)}
                            </p>
                          )}
                          <p className={`text-base font-black ${discardedCount > 0 ? "text-emerald-700" : "text-slate-900"}`}>
                            {formatCurrency(liveRealTotal)}
                          </p>
                        </div>
                      </div>

                      {/* Lista rápida para descartar productos que NO llegaron directamente aquí */}
                      <div className="space-y-1.5 pt-1 border-t border-slate-100">
                        <div className="flex items-center justify-between text-[11px] text-slate-500 font-semibold">
                          <span>Toca &quot;Descartar&quot; si algún producto no llegó:</span>
                          {discardedCount > 0 && (
                            <span className="text-red-600 font-bold">
                              -{formatCurrency(missingAmount)} ({discardedCount} desc.)
                            </span>
                          )}
                        </div>

                        <div className="space-y-1.5 max-h-64 overflow-y-auto pr-0.5">
                          {order.items.map((item) => {
                            const isDiscarded = Boolean(discardedMap[item.productId]);
                            return (
                              <div
                                key={item.productId}
                                className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border transition-colors ${
                                  isDiscarded
                                    ? "bg-red-50/70 border-red-200"
                                    : "bg-slate-50/80 border-slate-200"
                                }`}
                              >
                                <div className="min-w-0 flex-1">
                                  <p
                                    className={`text-xs font-bold truncate ${
                                      isDiscarded ? "line-through text-red-500" : "text-slate-900"
                                    }`}
                                  >
                                    {item.name}
                                  </p>
                                  <p className={`text-[11px] ${isDiscarded ? "text-red-400 line-through" : "text-slate-500"}`}>
                                    {item.requestedPacks} {item.packageType || "paq"}
                                    {item.requestedLoose > 0 ? ` + ${item.requestedLoose} pz` : ""} · {formatCurrency(item.requestedCost)}
                                  </p>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => toggleInlineDiscard(order.id, item.productId)}
                                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0 transition-colors cursor-pointer ${
                                    isDiscarded
                                      ? "bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
                                      : "bg-red-100 text-red-700 hover:bg-red-200"
                                  }`}
                                >
                                  {isDiscarded ? (
                                    <>
                                      <RotateCcw className="w-3 h-3" /> Incluir
                                    </>
                                  ) : (
                                    <>
                                      <X className="w-3.5 h-3.5" /> Descartar
                                    </>
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleQuickConfirmOrder(order)}
                          className="flex-1 min-w-[170px] h-10 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <ClipboardCheck className="w-4 h-4" />
                          {discardedCount > 0
                            ? `Confirmar (${formatCurrency(liveRealTotal)})`
                            : "Confirmar Entrega"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmingOrder(order)}
                          className="h-10 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                          title="Ajustar cantidades parciales (cajas/piezas)"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" /> Parciales
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const msg = buildOrderWhatsAppMessage(order);
                            window.open(buildWhatsAppUrl(contacts.buyerPhone || "", msg), "_blank");
                          }}
                          className="h-10 w-10 rounded-xl border border-emerald-300 text-emerald-700 hover:bg-emerald-50 flex items-center justify-center cursor-pointer"
                          title="Reenviar pedido por WhatsApp"
                        >
                          <Send className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`¿Eliminar el pedido ${order.folio}?`)) deleteOrder(order.id);
                          }}
                          className="h-10 w-10 rounded-xl border border-red-200 text-red-500 hover:bg-red-50 flex items-center justify-center cursor-pointer"
                          title="Eliminar pedido"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {confirmedOrders.length > 0 && (
              <div className="space-y-2.5 pt-2">
                <h2 className="text-xs font-black uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Confirmados — Cálculo Real ({confirmedOrders.length})
                </h2>

                {confirmedOrders.map((order) => {
                  const missingCount = order.items.filter((i) => i.deliveryStatus === "missing").length;
                  const partialCount = order.items.filter((i) => i.deliveryStatus === "partial").length;
                  const diff = Math.max(0, order.requestedTotalCost - order.deliveredTotalCost);

                  return (
                    <div
                      key={order.id}
                      className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 uppercase">
                              Confirmado · {order.folio}
                            </span>
                            {missingCount > 0 && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700">
                                {missingCount} no llegó
                              </span>
                            )}
                            {partialCount > 0 && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                                {partialCount} parcial
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-1">
                            {order.date} · Recibidos: <strong>{order.deliveredTotalPieces}</strong> /{" "}
                            {order.requestedTotalPieces} pz
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          {diff > 0.01 && (
                            <p className="text-[11px] text-slate-400 line-through">
                              {formatCurrency(order.requestedTotalCost)}
                            </p>
                          )}
                          <p className="text-base font-black text-emerald-700">
                            {formatCurrency(order.deliveredTotalCost)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => setConfirmingOrder(order)}
                          className="flex-1 min-w-[160px] h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold cursor-pointer"
                        >
                          Revisar / Editar (Fecha y Prod.)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const msg = buildDeliveryConfirmationMessage(order);
                            window.open(buildWhatsAppUrl(contacts.buyerPhone || "", msg), "_blank");
                          }}
                          className="px-3 h-9 rounded-lg border border-emerald-300 text-emerald-700 hover:bg-emerald-50 text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" /> WhatsApp
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`¿Eliminar el pedido confirmado ${order.folio}?`)) {
                              deleteOrder(order.id);
                            }
                          }}
                          className="h-9 w-9 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 3: VENTAS Y GASTOS ================= */}
        {activeTab === "ventas" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-xs">
                <p className="text-[11px] font-bold uppercase text-slate-500">Venta Hoy</p>
                <p className="text-2xl font-black text-emerald-600 mt-0.5">
                  {formatCurrency(todaySalesTotal)}
                </p>
              </div>
              <div className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-xs">
                <p className="text-[11px] font-bold uppercase text-slate-500">Esta Semana</p>
                <p className="text-2xl font-black text-primary mt-0.5">
                  {formatCurrency(currentWeekControl.weeklySalesTotal)}
                </p>
                <p className="text-[10px] text-slate-500 font-semibold mt-0.5">
                  Bill: {formatCurrency(currentWeekControl.weeklyBillsTotal)} · Mon:{" "}
                  {formatCurrency(currentWeekControl.weeklyCoinsTotal)}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <h2 className="text-base font-black text-slate-900 flex items-center gap-1.5">
                    <DollarSign className="w-4 h-4 text-emerald-600" /> Capturar Venta (Billete + Moneda)
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Se agregará a la semana:{" "}
                    <strong className="text-primary">
                      {formatWeekRangeLabel(toLocalYYYYMMDD(getWeekStartSaturday(saleDate)))}
                    </strong>
                  </p>
                </div>
              </div>

              {/* Botones rápidos de fecha (Hoy / Ayer / Antier + calendario) */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">1. ¿De qué día es la venta?</label>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[
                    { label: "Hoy", val: getOffsetDateYYYYMMDD(0) },
                    { label: "Ayer", val: getOffsetDateYYYYMMDD(-1) },
                    { label: "Antier", val: getOffsetDateYYYYMMDD(-2) },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setSaleDate(opt.val)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                        saleDate === opt.val
                          ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                  <input
                    type="date"
                    value={saleDate}
                    onChange={(e) => setSaleDate(e.target.value)}
                    className="h-9 px-2 rounded-lg text-sm sm:text-xs bg-slate-50 border border-slate-200 font-semibold flex-1 min-w-[130px] sm:flex-none sm:ml-auto"
                  />
                </div>
              </div>

              {/* Sucursal */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="text-xs font-bold text-slate-700">2. Elige la Sucursal</label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setShowQuickBranchForm((v) => !v)}
                      className="text-[11px] font-bold text-emerald-700 hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Nueva sucursal
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => setShowAllBranches((v) => !v)}
                        className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                      >
                        {showAllBranches ? "Solo mi ruta" : "Ver todas"}
                      </button>
                    )}
                  </div>
                </div>

                {showQuickBranchForm && (
                  <div className="flex gap-2 p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                    <input
                      type="text"
                      placeholder="Nombre de la nueva sucursal (ej. Planta Sur)"
                      value={quickBranchName}
                      onChange={(e) => setQuickBranchName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleQuickAddBranch();
                        }
                      }}
                      className="flex-1 h-9 px-3 rounded-lg bg-white border border-emerald-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-400"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={handleQuickAddBranch}
                      disabled={!quickBranchName.trim()}
                      className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold shrink-0 cursor-pointer"
                    >
                      Agregar
                    </button>
                  </div>
                )}

                {selectableBranches.length === 0 ? (
                  <div className="p-3 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-center space-y-2">
                    <p className="text-xs text-slate-600">
                      No hay sucursales asignadas a {activeOperator.name}.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowQuickBranchForm(true)}
                      className="px-3 py-1.5 rounded-lg border border-emerald-300 bg-white text-emerald-700 text-xs font-bold cursor-pointer"
                    >
                      + Dar de alta primera sucursal
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {selectableBranches.map((b) => {
                      const active = saleBranchId === b.id;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setSaleBranchId(b.id)}
                          className={`p-2.5 rounded-xl border text-left transition-all flex items-center gap-2 cursor-pointer ${
                            active
                              ? "bg-primary text-white border-primary shadow-sm"
                              : "bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100"
                          }`}
                        >
                          <Store className={`w-4 h-4 shrink-0 ${active ? "text-blue-200" : "text-primary"}`} />
                          <span className="text-xs font-bold truncate">{b.name}</span>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setShowQuickBranchForm(true)}
                      className="p-2.5 rounded-xl border border-dashed border-emerald-300 bg-emerald-50/40 hover:bg-emerald-50 text-emerald-700 text-left transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4 shrink-0" />
                      <span className="text-xs font-bold truncate">Nueva sucursal</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Billete + Moneda */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700">3. Cantidad Recaudada</label>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                      <Banknote className="w-3.5 h-3.5" /> Billete ($)
                    </span>
                    <input
                      type="number"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={saleBills}
                      onChange={(e) => setSaleBills(e.target.value)}
                      className="w-full h-12 px-3 rounded-xl text-lg font-black text-emerald-700 bg-emerald-50/50 border border-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold text-amber-700 flex items-center gap-1">
                      <Coins className="w-3.5 h-3.5" /> Moneda ($)
                    </span>
                    <input
                      type="number"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={saleCoins}
                      onChange={(e) => setSaleCoins(e.target.value)}
                      className="w-full h-12 px-3 rounded-xl text-lg font-black text-amber-700 bg-amber-50/50 border border-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                  </div>
                </div>

                {/* Resumen live + botón guardar */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 flex-1">
                    <p className="text-[10px] uppercase font-bold text-slate-500">Total a Guardar</p>
                    <p className="text-lg font-black text-slate-900 leading-tight">
                      {formatCurrency(parsedSaleTotal)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveSale}
                    disabled={!saleBranchId || parsedSaleTotal <= 0}
                    className="h-14 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-black text-sm shrink-0 cursor-pointer shadow-sm"
                  >
                    Guardar Venta
                  </button>
                </div>
              </div>
            </div>

            {/* Historial de ventas recientes */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-2.5">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">
                Últimas Ventas Registradas ({mySales.length})
              </h3>
              {mySales.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">
                  Aún no has capturado ventas. Selecciona día, sucursal y captura billete y moneda arriba.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                  {mySales.slice(0, 25).map((c) => {
                    const branchName = branches.find((b) => b.id === c.branchId)?.name || "Sucursal";
                    const billsVal = c.bills !== undefined ? c.bills : c.amount;
                    const coinsVal = c.coins !== undefined ? c.coins : 0;
                    return (
                      <div key={c.id} className="py-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-slate-900">{branchName}</p>
                          {editingSaleId === c.id ? (
                            <div className="flex items-center gap-1.5 mt-1">
                              <input
                                type="date"
                                value={editingSaleDateVal}
                                onChange={(e) => setEditingSaleDateVal(e.target.value)}
                                className="h-7 px-2 rounded-md border border-slate-300 text-xs font-semibold bg-white"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (editingSaleDateVal) {
                                    updateSaleDate(c.id, editingSaleDateVal);
                                    showToast(`Fecha de venta actualizada a ${editingSaleDateVal}.`);
                                  }
                                  setEditingSaleId(null);
                                }}
                                className="h-7 px-2 rounded-md bg-emerald-600 text-white text-xs font-bold flex items-center cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="text-[11px] text-slate-500 flex items-center gap-1.5 flex-wrap mt-0.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingSaleId(c.id);
                                  setEditingSaleDateVal(c.date.includes("T") ? c.date.split("T")[0] : c.date);
                                }}
                                className="inline-flex items-center gap-0.5 hover:text-primary underline decoration-dotted cursor-pointer"
                                title="Toca para cambiar fecha"
                              >
                                <Calendar className="w-3 h-3" /> {c.date}
                              </button>
                              <span className="text-emerald-700 font-semibold">
                                Bill: {formatCurrency(billsVal)}
                              </span>
                              <span className="text-amber-700 font-semibold">
                                Mon: {formatCurrency(coinsVal)}
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-base font-black text-emerald-600">
                            {formatCurrency(c.amount)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`¿Borrar venta de ${formatCurrency(c.amount)} en ${branchName}?`)) {
                                deleteSale(c.id);
                              }
                            }}
                            className="p-1.5 text-slate-400 hover:text-red-500 rounded-md hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* MÓDULO DE GASTOS ABAJO DE VENTAS */}
            <ExpensesSection
              operatorId={activeOperator.id}
              operatorName={activeOperator.name}
              expenses={myExpenses}
              defaultDate={saleDate}
              onAddExpense={(exp) => {
                addExpense(exp);
                showToast(`Gasto de ${formatCurrency(exp.amount)} registrado.`);
              }}
              onUpdateExpenseDate={(id, newDate) => {
                updateExpenseDate(id, newDate);
                showToast(`Fecha de gasto cambiada a ${newDate}.`);
              }}
              onDeleteExpense={deleteExpense}
            />
          </div>
        )}

        {/* ================= TAB 4: CONTROL SEMANAL Y REPORTE AL JEFE ================= */}
        {activeTab === "reporte" && (
          <div className="space-y-4">
            {/* Navegador de Semanas (Sábado a Viernes) */}
            <div className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <h1 className="text-lg font-black text-slate-900">Control Semanal y Reporte</h1>
                  <p className="text-xs text-slate-500">
                    Elige cualquier semana (Sábado a Viernes) para revisar o mandar el reporte al jefe.
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedWeekSat(shiftWeekSaturday(currentWeekSat, -1))}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                      selectedWeekSat === shiftWeekSaturday(currentWeekSat, -1)
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    Semana Pasada
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedWeekSat(currentWeekSat)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                      selectedWeekSat === currentWeekSat
                        ? "bg-primary text-white border-primary"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    Esta Semana
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl p-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedWeekSat((prev) => shiftWeekSaturday(prev, -1))}
                  className="h-9 px-2.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" /> Anterior
                </button>
                <div className="text-center">
                  <p className="text-[10px] font-bold uppercase text-slate-400 leading-none">
                    Semana (Sáb – Vie)
                  </p>
                  <p className="text-sm font-black text-slate-900 mt-0.5">
                    {weeklyControl.weekLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedWeekSat((prev) => shiftWeekSaturday(prev, 1))}
                  className="h-9 px-2.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  Siguiente <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {weeklyControl.pendingOrdersCount > 0 && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-amber-900 font-medium">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Tienes <strong>{weeklyControl.pendingOrdersCount}</strong> pedido(s) sin confirmar entrega en esta semana.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("confirmar")}
                  className="px-2.5 py-1 rounded-lg border border-amber-400 bg-white text-amber-800 text-[11px] font-bold shrink-0 cursor-pointer"
                >
                  Confirmar
                </button>
              </div>
            )}

            {/* TABLA CONTROL SEMANAL ESTILO EXCEL */}
            <WeeklyControlTable weekly={weeklyControl} />

            {/* MÓDULO DE GASTOS DE ESTA SEMANA (EDITABLE DIRECTO AQUÍ) */}
            <ExpensesSection
              operatorId={activeOperator.id}
              operatorName={activeOperator.name}
              expenses={weeklyControl.weekExpenses}
              allOperatorExpenses={myExpenses}
              defaultDate={selectedWeekSat === currentWeekSat ? todayStr : selectedWeekSat}
              onAddExpense={(exp) => {
                addExpense(exp);
                showToast(`Gasto de ${formatCurrency(exp.amount)} agregado a la semana.`);
              }}
              onUpdateExpenseDate={(id, newDate) => {
                updateExpenseDate(id, newDate);
                showToast(`Fecha de gasto cambiada a ${newDate}.`);
              }}
              onDeleteExpense={deleteExpense}
            />

            {/* Diagramas visuales */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
                <h3 className="text-sm font-black text-slate-900 mb-1">
                  Balance Semanal (Con Gastos)
                </h3>
                <p className="text-[11px] text-slate-500 mb-3">
                  Ventas vs Pedido Real vs Gastos vs Utilidad Neta.
                </p>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={balanceChartData} margin={{ top: 20, right: 12, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{ fill: "#334155", fontSize: 11, fontWeight: 700 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: "#64748B", fontSize: 10 }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) => `$${v}`}
                      />
                      <Tooltip
                        formatter={(value: unknown) => [formatCurrency(Number(value || 0)), "Monto"]}
                        contentStyle={{ borderRadius: "10px", borderColor: "#E2E8F0" }}
                      />
                      <Bar dataKey="monto" radius={[8, 8, 0, 0]} maxBarSize={52}>
                        {balanceChartData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                        <LabelList
                          dataKey="monto"
                          position="top"
                          formatter={(v: unknown) => `$${Number(v || 0).toFixed(0)}`}
                          fill="#0F172A"
                          fontSize={10}
                          fontWeight={700}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
                <h3 className="text-sm font-black text-slate-900 mb-3">
                  Ventas por Sucursal ({weeklyControl.weekLabel})
                </h3>
                {weeklyControl.salesByBranchSummary.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                    Sin ventas registradas en esta semana.
                  </div>
                ) : (
                  <div className="h-52 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={weeklyControl.salesByBranchSummary}
                        margin={{ top: 20, right: 12, left: 0, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis
                          dataKey="name"
                          tick={{ fill: "#334155", fontSize: 11, fontWeight: 600 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          tick={{ fill: "#64748B", fontSize: 10 }}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(v) => `$${v}`}
                        />
                        <Tooltip
                          formatter={(value: unknown) => [formatCurrency(Number(value || 0)), "Ventas"]}
                          contentStyle={{ borderRadius: "10px", borderColor: "#E2E8F0" }}
                        />
                        <Bar dataKey="total" fill="#0052FF" radius={[8, 8, 0, 0]} maxBarSize={48}>
                          <LabelList
                            dataKey="total"
                            position="top"
                            formatter={(v: unknown) => `$${Number(v || 0).toFixed(0)}`}
                            fill="#0F172A"
                            fontSize={10}
                            fontWeight={700}
                          />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>

            {/* Acciones de Envío al Jefe */}
            <div className="bg-slate-900 rounded-2xl p-4 text-white space-y-2.5 shadow-lg">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-300">
                  Enviar Control Semanal al Jefe
                </p>
                <p className="text-xs text-slate-300 mt-0.5">
                  Comparte el reporte semanal por WhatsApp, baja la tabla como imagen PNG o descárgala en Excel.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={handleSendReportToBoss}
                  className="w-full h-11 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" /> WhatsApp al Jefe
                </button>
                <button
                  type="button"
                  disabled={exportingImage}
                  onClick={handleShareOrDownloadDiagram}
                  className="w-full h-11 rounded-xl bg-primary hover:bg-primary/90 disabled:opacity-60 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  {typeof navigator !== "undefined" && "share" in navigator ? (
                    <Share2 className="w-4 h-4" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  {exportingImage ? "Generando..." : "Imagen Control (PNG)"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exportWeeklyControlCSV(weeklyControl);
                    showToast("Archivo Excel (.csv) descargado.");
                  }}
                  className="w-full h-11 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-400" /> Exportar Excel
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Nav */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-slate-200 shadow-[0_-4px_16px_rgba(15,23,42,0.06)]"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="max-w-2xl mx-auto grid grid-cols-4 h-16">
          <button
            type="button"
            onClick={() => setActiveTab("pedido")}
            className={`flex flex-col items-center justify-center gap-0.5 transition-colors relative cursor-pointer ${
              activeTab === "pedido" ? "text-primary font-black" : "text-slate-500 font-medium"
            }`}
          >
            <ShoppingCart className="w-5 h-5" />
            <span className="text-[11px]">Pedido</span>
            {draftItems.length > 0 && (
              <span className="absolute top-1.5 right-1/2 translate-x-4 bg-primary text-white text-[9px] font-black rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center">
                {draftItems.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("confirmar")}
            className={`flex flex-col items-center justify-center gap-0.5 transition-colors relative cursor-pointer ${
              activeTab === "confirmar" ? "text-primary font-black" : "text-slate-500 font-medium"
            }`}
          >
            <ClipboardCheck className="w-5 h-5" />
            <span className="text-[11px]">Confirmar</span>
            {pendingOrders.length > 0 && (
              <span className="absolute top-1.5 right-1/2 translate-x-4 bg-amber-500 text-white text-[9px] font-black rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center animate-pulse">
                {pendingOrders.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("ventas")}
            className={`flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              activeTab === "ventas" ? "text-primary font-black" : "text-slate-500 font-medium"
            }`}
          >
            <DollarSign className="w-5 h-5" />
            <span className="text-[11px]">Ventas</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("reporte")}
            className={`flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              activeTab === "reporte" ? "text-primary font-black" : "text-slate-500 font-medium"
            }`}
          >
            <BarChart3 className="w-5 h-5" />
            <span className="text-[11px]">Reporte</span>
          </button>
        </div>
      </nav>

      {confirmingOrder && (
        <OrderConfirmSheet
          order={confirmingOrder}
          buyerPhone={contacts.buyerPhone || ""}
          initialDiscardedIds={inlineDiscarded[confirmingOrder.id]}
          onClose={() => setConfirmingOrder(null)}
          onSave={(id, items, newDate) => {
            confirmOrder(id, items, { date: newDate });
            if (newDate) updateOrderDate(id, newDate);
            setInlineDiscarded((prev) => {
              const copy = { ...prev };
              delete copy[id];
              return copy;
            });
            showToast(`Pedido ${confirmingOrder.folio} actualizado (${newDate || confirmingOrder.date}).`);
          }}
        />
      )}

      {catalogOpen && (
        <CatalogModal
          operatorId={activeOperator.id}
          isAdmin={isAdmin}
          onClose={() => setCatalogOpen(false)}
        />
      )}
    </div>
  );
}
