"use client";

import { useState } from "react";
import { CheckCircle2, AlertTriangle, XCircle, Minus, Plus, CheckCheck, Send, X, Calendar } from "lucide-react";
import { RepartidorOrder, OrderItem } from "@/store/useRepartidorStore";
import {
  formatCurrency,
  buildDeliveryConfirmationMessage,
  buildWhatsAppUrl,
} from "@/lib/whatsapp";

type Props = {
  order: RepartidorOrder;
  buyerPhone: string;
  initialDiscardedIds?: Record<string, boolean>;
  onClose: () => void;
  onSave: (orderId: string, confirmedItems: OrderItem[], newDate?: string) => void;
};

function recalcItem(item: OrderItem, packs: number, loose: number): OrderItem {
  const safePacks = Math.max(0, packs);
  const safeLoose = Math.max(0, loose);
  const piecesPerPack = Math.max(1, item.piecesPerPack || 1);
  const totalPieces = safePacks * piecesPerPack + safeLoose;
  const costPerPiece = item.packCost / piecesPerPack;
  const deliveredCost = safePacks * item.packCost + safeLoose * costPerPiece;

  let deliveryStatus: OrderItem["deliveryStatus"] = "partial";
  if (totalPieces === 0) {
    deliveryStatus = "missing";
  } else if (safePacks === item.requestedPacks && safeLoose === item.requestedLoose) {
    deliveryStatus = "complete";
  }

  return {
    ...item,
    deliveredPacks: safePacks,
    deliveredLoose: safeLoose,
    deliveredTotalPieces: totalPieces,
    deliveredCost,
    deliveryStatus,
  };
}

export function OrderConfirmSheet({ order, buyerPhone, initialDiscardedIds, onClose, onSave }: Props) {
  const [editedDate, setEditedDate] = useState<string>(
    order.date.includes("T") ? order.date.split("T")[0] : order.date
  );
  const [items, setItems] = useState<OrderItem[]>(() =>
    order.items.map((item) => {
      if (order.status === "confirmed") return { ...item };
      if (initialDiscardedIds?.[item.productId]) {
        return recalcItem(item, 0, 0);
      }
      return recalcItem(item, item.requestedPacks, item.requestedLoose);
    })
  );

  const setStatus = (productId: string, mode: "complete" | "partial" | "missing") => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.productId !== productId) return item;
        if (mode === "complete") {
          return recalcItem(item, item.requestedPacks, item.requestedLoose);
        }
        if (mode === "missing") {
          return recalcItem(item, 0, 0);
        }
        const nextPacks =
          item.deliveredPacks === item.requestedPacks && item.requestedPacks > 1
            ? item.requestedPacks - 1
            : item.deliveredPacks === 0 && item.requestedPacks > 0
              ? 1
              : item.deliveredPacks;
        const nextLoose =
          nextPacks === item.requestedPacks &&
          item.deliveredLoose === item.requestedLoose &&
          item.requestedLoose > 0
            ? item.requestedLoose - 1
            : item.deliveredLoose;
        const recalculated = recalcItem(item, nextPacks, nextLoose);
        return { ...recalculated, deliveryStatus: "partial" };
      })
    );
  };

  const adjustQty = (productId: string, field: "packs" | "loose", delta: number) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.productId !== productId) return item;
        const nextPacks = field === "packs" ? Math.max(0, item.deliveredPacks + delta) : item.deliveredPacks;
        const nextLoose = field === "loose" ? Math.max(0, item.deliveredLoose + delta) : item.deliveredLoose;
        return recalcItem(item, nextPacks, nextLoose);
      })
    );
  };

  const markAllComplete = () => {
    setItems((prev) =>
      prev.map((item) => recalcItem(item, item.requestedPacks, item.requestedLoose))
    );
  };

  const requestedTotal = order.requestedTotalCost;
  const deliveredTotal = items.reduce((s, i) => s + i.deliveredCost, 0);
  const missingDiff = Math.max(0, requestedTotal - deliveredTotal);
  const completeCount = items.filter((i) => i.deliveryStatus === "complete").length;
  const partialCount = items.filter((i) => i.deliveryStatus === "partial").length;
  const missingCount = items.filter((i) => i.deliveryStatus === "missing").length;

  const handleConfirmAndSave = (alsoSendWhatsApp: boolean) => {
    onSave(order.id, items, editedDate);
    if (alsoSendWhatsApp) {
      const updatedPreview: RepartidorOrder = {
        ...order,
        date: editedDate || order.date,
        status: "confirmed",
        items,
        deliveredTotalPacks: items.reduce((s, i) => s + i.deliveredPacks, 0),
        deliveredTotalPieces: items.reduce((s, i) => s + i.deliveredTotalPieces, 0),
        deliveredTotalCost: deliveredTotal,
      };
      const msg = buildDeliveryConfirmationMessage(updatedPreview);
      window.open(buildWhatsAppUrl(buyerPhone, msg), "_blank");
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <div className="bg-white w-full sm:max-w-xl max-h-[88dvh] rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="px-4 py-3.5 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div>
            <p className="text-xs text-blue-300 font-bold uppercase tracking-wider">
              Confirmar / Editar · {order.folio}
            </p>
            <h3 className="text-base font-bold">Fecha y productos recibidos</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/10 text-slate-300 cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Barra de Fecha editable + Todo Completo */}
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 shrink-0">
              <Calendar className="w-3.5 h-3.5 text-primary" /> Fecha del Pedido:
            </label>
            <input
              type="date"
              value={editedDate}
              onChange={(e) => setEditedDate(e.target.value)}
              className="h-9 px-2.5 rounded-lg bg-white border border-slate-300 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs text-slate-600 font-medium">
              <span className="text-emerald-700 font-bold">{completeCount} ok</span> ·{" "}
              <span className="text-amber-700 font-bold">{partialCount} parcial</span> ·{" "}
              <span className="text-red-600 font-bold">{missingCount} faltante</span>
            </div>
            <button
              type="button"
              onClick={markAllComplete}
              className="inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-emerald-300 text-emerald-700 bg-white hover:bg-emerald-50 cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5 mr-1" /> Todo Completo
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
          {items.map((item) => {
            const isComplete = item.deliveryStatus === "complete";
            const isPartial = item.deliveryStatus === "partial";
            const isMissing = item.deliveryStatus === "missing";

            return (
              <div
                key={item.productId}
                className={`rounded-xl border p-3 transition-colors ${
                  isMissing
                    ? "bg-red-50/70 border-red-200"
                    : isPartial
                      ? "bg-amber-50/70 border-amber-200"
                      : "bg-white border-slate-200"
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-2.5">
                  <div>
                    <p className="font-bold text-slate-900 text-sm leading-tight">{item.name}</p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Pedido: <strong>{item.requestedPacks}</strong> {item.packageType || "paq"}
                      {item.requestedLoose > 0 ? ` + ${item.requestedLoose} pz` : ""} (
                      {item.requestedTotalPieces} pz · {formatCurrency(item.requestedCost)})
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs text-slate-500">Recibido</p>
                    <p
                      className={`text-sm font-black ${
                        isMissing ? "text-red-600" : isPartial ? "text-amber-700" : "text-emerald-700"
                      }`}
                    >
                      {formatCurrency(item.deliveredCost)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setStatus(item.productId, "complete")}
                    className={`flex items-center justify-center gap-1 py-2 px-2 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                      isComplete
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-emerald-50"
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Completo
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatus(item.productId, "partial")}
                    className={`flex items-center justify-center gap-1 py-2 px-2 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                      isPartial
                        ? "bg-amber-500 text-white border-amber-500 shadow-xs"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-amber-50"
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5" /> Parcial
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatus(item.productId, "missing")}
                    className={`flex items-center justify-center gap-1 py-2 px-2 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                      isMissing
                        ? "bg-red-600 text-white border-red-600 shadow-xs"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-red-50"
                    }`}
                  >
                    <XCircle className="w-3.5 h-3.5" /> Descartar
                  </button>
                </div>

                {isPartial && (
                  <div className="mt-2.5 pt-2.5 border-t border-amber-200/80 grid grid-cols-2 gap-2">
                    <div className="bg-white rounded-lg p-2 border border-amber-200">
                      <p className="text-[11px] font-bold text-slate-600 mb-1">
                        {item.packageType || "Paquetes"} recibidos
                      </p>
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => adjustQty(item.productId, "packs", -1)}
                          className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center font-bold text-slate-800 cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="text-base font-black text-slate-900">{item.deliveredPacks}</span>
                        <button
                          type="button"
                          onClick={() => adjustQty(item.productId, "packs", 1)}
                          className="w-8 h-8 rounded-lg bg-amber-100 hover:bg-amber-200 flex items-center justify-center font-bold text-amber-900 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="bg-white rounded-lg p-2 border border-amber-200">
                      <p className="text-[11px] font-bold text-slate-600 mb-1">Piezas sueltas</p>
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => adjustQty(item.productId, "loose", -1)}
                          className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center font-bold text-slate-800 cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="text-base font-black text-slate-900">{item.deliveredLoose}</span>
                        <button
                          type="button"
                          onClick={() => adjustQty(item.productId, "loose", 1)}
                          className="w-8 h-8 rounded-lg bg-amber-100 hover:bg-amber-200 flex items-center justify-center font-bold text-amber-900 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div
          className="p-4 bg-slate-50 border-t border-slate-200 space-y-3 shrink-0"
          style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 1rem)" }}
        >
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-white rounded-lg p-2 border border-slate-200">
              <p className="text-[10px] font-bold uppercase text-slate-500">Solicitado</p>
              <p className="text-sm font-bold text-slate-700">{formatCurrency(requestedTotal)}</p>
            </div>
            <div className="bg-emerald-50 rounded-lg p-2 border border-emerald-200">
              <p className="text-[10px] font-bold uppercase text-emerald-700">Real Recibido</p>
              <p className="text-sm font-black text-emerald-700">{formatCurrency(deliveredTotal)}</p>
            </div>
            <div className="bg-red-50 rounded-lg p-2 border border-red-200">
              <p className="text-[10px] font-bold uppercase text-red-600">Faltante</p>
              <p className="text-sm font-bold text-red-600">{formatCurrency(missingDiff)}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleConfirmAndSave(false)}
              className="w-full h-11 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" /> Guardar Cálculo Real
            </button>
            <button
              type="button"
              onClick={() => handleConfirmAndSave(true)}
              className="w-full h-11 rounded-xl border border-emerald-500 bg-white text-emerald-700 hover:bg-emerald-50 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" /> Guardar y Avisar WhatsApp
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
