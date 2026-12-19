import { RepartidorOrder } from "@/store/useRepartidorStore";
import { WeeklyControlData } from "./weekUtils";

export function formatCurrency(val: number): string {
  return `$${Number(val || 0).toLocaleString("es-MX", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function cleanWhatsAppPhone(raw: string): string {
  const digits = (raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `52${digits}`;
  return digits;
}

export function buildWhatsAppUrl(phone: string, text: string): string {
  const cleaned = cleanWhatsAppPhone(phone);
  const encoded = encodeURIComponent(text);
  if (cleaned) {
    return `https://wa.me/${cleaned}?text=${encoded}`;
  }
  return `https://api.whatsapp.com/send?text=${encoded}`;
}

export function buildOrderWhatsAppMessage(order: RepartidorOrder): string {
  const lines: string[] = [];
  lines.push(`📦 *PEDIDO DE PRODUCTOS — ${order.folio}*`);
  lines.push(`👤 *Repartidor:* ${order.operatorName}`);
  lines.push(`📅 *Fecha:* ${order.date}`);
  lines.push(`──────────────────────`);

  order.items.forEach((item, idx) => {
    const qtyParts: string[] = [];
    if (item.requestedPacks > 0) {
      qtyParts.push(`${item.requestedPacks} ${item.packageType || "Paq"}`);
    }
    if (item.requestedLoose > 0) {
      qtyParts.push(`${item.requestedLoose} pz sueltas`);
    }
    lines.push(
      `${idx + 1}. *${item.name}* — ${qtyParts.join(" + ")} (${item.requestedTotalPieces} pz)`
    );
  });

  lines.push(`──────────────────────`);
  lines.push(`📊 *Total cajas/paquetes:* ${order.requestedTotalPacks}`);
  lines.push(`🔢 *Total piezas:* ${order.requestedTotalPieces} pz`);

  if (order.notes?.trim()) {
    lines.push(`📝 *Nota:* ${order.notes.trim()}`);
  }

  lines.push(`\n_Enviado desde App Repartidor_`);
  return lines.join("\n");
}

export function buildDeliveryConfirmationMessage(order: RepartidorOrder): string {
  const lines: string[] = [];
  lines.push(`✅ *CONFIRMACIÓN DE ENTREGA — ${order.folio}*`);
  lines.push(`👤 *Repartidor:* ${order.operatorName}`);
  lines.push(`📅 *Fecha:* ${order.date}`);
  lines.push(`──────────────────────`);

  const complete = order.items.filter((i) => i.deliveryStatus === "complete");
  const partial = order.items.filter((i) => i.deliveryStatus === "partial");
  const missing = order.items.filter((i) => i.deliveryStatus === "missing");

  if (complete.length > 0) {
    lines.push(`✅ *Completos (${complete.length}):*`);
    complete.forEach((i) => {
      lines.push(
        `  • ${i.name}: ${i.deliveredPacks} paq${i.deliveredLoose > 0 ? ` + ${i.deliveredLoose} pz` : ""} (${formatCurrency(i.deliveredCost)})`
      );
    });
  }

  if (partial.length > 0) {
    lines.push(`\n⚠️ *Parciales (${partial.length}):*`);
    partial.forEach((i) => {
      lines.push(
        `  • ${i.name}: Pedí ${i.requestedTotalPieces} pz → Recibí ${i.deliveredTotalPieces} pz (${formatCurrency(i.deliveredCost)})`
      );
    });
  }

  if (missing.length > 0) {
    lines.push(`\n❌ *Descartados / No llegaron (${missing.length}):*`);
    missing.forEach((i) => {
      lines.push(`  • ${i.name} (se pidieron ${i.requestedTotalPieces} pz)`);
    });
  }

  const diff = Math.max(0, order.requestedTotalCost - order.deliveredTotalCost);
  lines.push(`──────────────────────`);
  lines.push(`📋 *Pedido original:* ${formatCurrency(order.requestedTotalCost)}`);
  lines.push(`💵 *Total REAL recibido:* ${formatCurrency(order.deliveredTotalCost)}`);
  if (diff > 0.01) {
    lines.push(`🔻 *Diferencia (faltantes):* ${formatCurrency(diff)}`);
  }

  return lines.join("\n");
}

export function buildWeeklyBossWhatsAppMessage(weekly: WeeklyControlData): string {
  const lines: string[] = [];
  lines.push(`📊 *CONTROL SEMANAL — ${weekly.operatorName.toUpperCase()}*`);
  lines.push(`🗓️ *Semana:* ${weekly.weekLabel}`);
  lines.push(`══════════════════════`);
  lines.push(`💵 *VENTA SEMANAL:* ${formatCurrency(weekly.weeklySalesTotal)}`);
  lines.push(
    `   • Billete: ${formatCurrency(weekly.weeklyBillsTotal)} | Moneda: ${formatCurrency(weekly.weeklyCoinsTotal)}`
  );
  lines.push(`📦 *PEDIDO (Real Confirmado):* ${formatCurrency(weekly.weeklyOrdersTotal)}`);
  lines.push(`📈 *GANANCIA BRUTA:* ${formatCurrency(weekly.grossProfit)} (${weekly.grossMarginPercent.toFixed(1)}%)`);

  if (weekly.pendingOrdersCount > 0) {
    lines.push(`⏳ _Nota: ${weekly.pendingOrdersCount} pedido(s) aún pendiente(s) de confirmar._`);
  }

  if (weekly.salesByBranchSummary.length > 0) {
    lines.push(`\n🏪 *Ventas por Sucursal:*`);
    weekly.salesByBranchSummary.forEach((b, idx) => {
      lines.push(
        `  ${idx + 1}. *${b.name}:* ${formatCurrency(b.total)} (Bill: ${formatCurrency(b.bills)} / Mon: ${formatCurrency(b.coins)})`
      );
    });
  } else {
    lines.push(`\n🏪 _Sin ventas registradas en esta semana._`);
  }

  const orderDaysWithVal = weekly.days.filter((d) => (weekly.dailyOrdersTotals[d.dateStr] || 0) > 0);
  if (orderDaysWithVal.length > 0) {
    lines.push(`\n📦 *Pedidos por Día:*`);
    orderDaysWithVal.forEach((d) => {
      lines.push(`  • ${d.shortLabel} (${d.dayNum}): ${formatCurrency(weekly.dailyOrdersTotals[d.dateStr] || 0)}`);
    });
  }

  lines.push(`\n💸 *GASTOS SEMANALES:* ${formatCurrency(weekly.totalExpenses)}`);
  if (weekly.expensesByCategory.sueldo > 0) {
    lines.push(`  • Sueldo ${weekly.operatorName}: ${formatCurrency(weekly.expensesByCategory.sueldo)}`);
  }
  if (weekly.expensesByCategory.gasolina > 0) {
    lines.push(`  • Gasolina: ${formatCurrency(weekly.expensesByCategory.gasolina)}`);
  }
  if (weekly.expensesByCategory.mantenimiento > 0) {
    lines.push(`  • Mantenimiento: ${formatCurrency(weekly.expensesByCategory.mantenimiento)}`);
  }
  if (weekly.expensesByCategory.otros > 0) {
    lines.push(`  • Otros gastos: ${formatCurrency(weekly.expensesByCategory.otros)}`);
  }

  lines.push(`══════════════════════`);
  lines.push(`✅ *UTILIDAD NETA FINAL:* ${formatCurrency(weekly.netProfitAfterExpenses)} (${weekly.netMarginPercent.toFixed(1)}%)`);
  lines.push(`_Generado desde App Repartidor_`);
  return lines.join("\n");
}
