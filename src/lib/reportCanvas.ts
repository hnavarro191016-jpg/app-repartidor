import { WeeklyControlData } from "./weekUtils";
import { formatCurrency } from "./whatsapp";

/**
 * Genera una imagen PNG estilo Excel ("CONTROL SEMANAL | Ventas · Pedidos · Ganancia")
 * lista para compartir por WhatsApp al jefe.
 */
export async function generateWeeklyControlImageBlob(
  weekly: WeeklyControlData
): Promise<Blob | null> {
  const days = weekly.days;
  const branches = weekly.branchRows;

  const col0W = 200; // Nombre sucursal / etiqueta
  const dayColW = 128; // Cada día
  const totalColW = 148; // Total semana
  const padX = 28;
  const tableW = col0W + days.length * dayColW + totalColW;
  const width = tableW + padX * 2;

  const rowH = 30;
  const headerH = 44;
  const branchBlockH = rowH * 4; // Header azul + Billete + Moneda + Total
  const summaryClientH = rowH * (branches.length + 2); // Header + filas + Total
  const financialBlockH = rowH * 5;
  const expensesBlockH = rowH * 6;
  const height =
    32 +
    headerH +
    rowH +
    branches.length * branchBlockH +
    24 +
    summaryClientH +
    24 +
    financialBlockH +
    24 +
    expensesBlockH +
    44;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Fondo blanco
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);

  const drawCell = (
    x: number,
    y: number,
    w: number,
    h: number,
    text: string,
    opts?: {
      bg?: string;
      color?: string;
      bold?: boolean;
      align?: "left" | "right" | "center";
      fontSize?: number;
      border?: string;
    }
  ) => {
    if (opts?.bg) {
      ctx.fillStyle = opts.bg;
      ctx.fillRect(x, y, w, h);
    }
    ctx.strokeStyle = opts?.border || "#CBD5E1";
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = opts?.color || "#0F172A";
    ctx.font = `${opts?.bold ? "700" : "500"} ${opts?.fontSize || 14}px system-ui, -apple-system, sans-serif`;
    ctx.textBaseline = "middle";
    const align = opts?.align || "left";
    ctx.textAlign = align;

    const textX =
      align === "right" ? x + w - 10 : align === "center" ? x + w / 2 : x + 10;
    ctx.fillText(text, textX, y + h / 2);
  };

  let y = 20;

  // Título principal estilo hoja Excel
  drawCell(
    padX,
    y,
    tableW,
    headerH,
    `CONTROL SEMANAL | Ventas · Pedidos · Ganancia — ${weekly.operatorName.toUpperCase()} (${weekly.weekLabel})`,
    {
      bg: "#E2E8F0",
      color: "#0F172A",
      bold: true,
      align: "center",
      fontSize: 16,
      border: "#94A3B8",
    }
  );
  y += headerH;

  // Encabezado de días
  drawCell(padX, y, col0W, rowH, "SUCURSAL / CONCEPTO", {
    bg: "#F8FAFC",
    color: "#334155",
    bold: true,
    align: "left",
    fontSize: 12,
  });
  days.forEach((d, idx) => {
    drawCell(padX + col0W + idx * dayColW, y, dayColW, rowH, `${d.label} (${d.dayNum})`, {
      bg: "#F8FAFC",
      color: "#0F172A",
      bold: true,
      align: "center",
      fontSize: 11,
    });
  });
  drawCell(padX + col0W + days.length * dayColW, y, totalColW, rowH, "TOTAL SEMANA", {
    bg: "#F1F5F9",
    color: "#0F172A",
    bold: true,
    align: "center",
    fontSize: 12,
  });
  y += rowH;

  // Bloque 1: Desglose Billete / Moneda / Total por Sucursal
  branches.forEach((br) => {
    // Barra azul nombre sucursal
    drawCell(padX, y, tableW, rowH, br.branchName.toUpperCase(), {
      bg: "#2B6CB0",
      color: "#FFFFFF",
      bold: true,
      align: "left",
      fontSize: 13,
      border: "#2B6CB0",
    });
    y += rowH;

    // Fila BILLETE
    drawCell(padX, y, col0W, rowH, "BILLETE", { bg: "#FFFFFF", color: "#334155", fontSize: 13 });
    days.forEach((d, idx) => {
      const val = br.billsByDate[d.dateStr] || 0;
      drawCell(padX + col0W + idx * dayColW, y, dayColW, rowH, val > 0 ? formatCurrency(val) : "", {
        bg: "#FFFFFF",
        color: "#0F172A",
        align: "right",
        fontSize: 13,
      });
    });
    drawCell(
      padX + col0W + days.length * dayColW,
      y,
      totalColW,
      rowH,
      formatCurrency(br.weeklyBills),
      { bg: "#F8FAFC", color: "#0F172A", bold: true, align: "right", fontSize: 13 }
    );
    y += rowH;

    // Fila MONEDA
    drawCell(padX, y, col0W, rowH, "MONEDA", { bg: "#FFFFFF", color: "#334155", fontSize: 13 });
    days.forEach((d, idx) => {
      const val = br.coinsByDate[d.dateStr] || 0;
      drawCell(padX + col0W + idx * dayColW, y, dayColW, rowH, val > 0 ? formatCurrency(val) : "", {
        bg: "#FFFFFF",
        color: "#0F172A",
        align: "right",
        fontSize: 13,
      });
    });
    drawCell(
      padX + col0W + days.length * dayColW,
      y,
      totalColW,
      rowH,
      formatCurrency(br.weeklyCoins),
      { bg: "#F8FAFC", color: "#0F172A", bold: true, align: "right", fontSize: 13 }
    );
    y += rowH;

    // Fila TOTAL (verde claro)
    drawCell(padX, y, col0W, rowH, "TOTAL", { bg: "#DCFCE7", color: "#14532D", bold: true, fontSize: 13 });
    days.forEach((d, idx) => {
      const val = br.totalByDate[d.dateStr] || 0;
      drawCell(padX + col0W + idx * dayColW, y, dayColW, rowH, formatCurrency(val), {
        bg: "#DCFCE7",
        color: "#14532D",
        bold: true,
        align: "right",
        fontSize: 13,
      });
    });
    drawCell(
      padX + col0W + days.length * dayColW,
      y,
      totalColW,
      rowH,
      formatCurrency(br.weeklyTotal),
      { bg: "#BBF7D0", color: "#14532D", bold: true, align: "right", fontSize: 13 }
    );
    y += rowH;
  });

  y += 20;

  // Bloque 2: Tabla consolidada CLIENTE
  drawCell(padX, y, col0W, rowH, "CLIENTE", {
    bg: "#1E3A5F",
    color: "#FFFFFF",
    bold: true,
    fontSize: 13,
  });
  days.forEach((d, idx) => {
    drawCell(padX + col0W + idx * dayColW, y, dayColW, rowH, d.label, {
      bg: "#1E3A5F",
      color: "#FFFFFF",
      bold: true,
      align: "center",
      fontSize: 12,
    });
  });
  drawCell(padX + col0W + days.length * dayColW, y, totalColW, rowH, "TOTAL", {
    bg: "#1E3A5F",
    color: "#FFFFFF",
    bold: true,
    align: "center",
    fontSize: 12,
  });
  y += rowH;

  branches.forEach((br) => {
    drawCell(padX, y, col0W, rowH, br.branchName.toUpperCase(), {
      bg: "#FFFFFF",
      color: "#0F172A",
      fontSize: 13,
    });
    days.forEach((d, idx) => {
      const val = br.totalByDate[d.dateStr] || 0;
      drawCell(padX + col0W + idx * dayColW, y, dayColW, rowH, formatCurrency(val), {
        bg: "#FFFFFF",
        color: "#0F172A",
        align: "right",
        fontSize: 13,
      });
    });
    drawCell(
      padX + col0W + days.length * dayColW,
      y,
      totalColW,
      rowH,
      formatCurrency(br.weeklyTotal),
      { bg: "#F8FAFC", color: "#0F172A", bold: true, align: "right", fontSize: 13 }
    );
    y += rowH;
  });

  // Fila TOTAL CLIENTES
  drawCell(padX, y, col0W, rowH, "TOTAL", {
    bg: "#DCFCE7",
    color: "#14532D",
    bold: true,
    fontSize: 13,
  });
  days.forEach((d, idx) => {
    drawCell(
      padX + col0W + idx * dayColW,
      y,
      dayColW,
      rowH,
      formatCurrency(weekly.dailySalesTotals[d.dateStr] || 0),
      { bg: "#DCFCE7", color: "#14532D", bold: true, align: "right", fontSize: 13 }
    );
  });
  drawCell(
    padX + col0W + days.length * dayColW,
    y,
    totalColW,
    rowH,
    formatCurrency(weekly.weeklySalesTotal),
    { bg: "#BBF7D0", color: "#14532D", bold: true, align: "right", fontSize: 14 }
  );
  y += rowH + 20;

  // Bloque 3: VENTA SEMANAL / PEDIDO / GANANCIA / MARGEN + PEDIDO POR DÍA
  const leftValW = dayColW + 20;
  const rightStartX = padX + col0W + leftValW;
  const rightAvailW = tableW - col0W - leftValW;
  const rightDayW = Math.floor(rightAvailW / days.length);

  // Fila 1: VENTA SEMANAL + Header Pedidos por día
  drawCell(padX, y, col0W, rowH, "VENTA SEMANAL", {
    bg: "#E0F2FE",
    color: "#0C4A6E",
    bold: true,
    fontSize: 13,
  });
  drawCell(padX + col0W, y, leftValW, rowH, formatCurrency(weekly.weeklySalesTotal), {
    bg: "#E0F2FE",
    color: "#0C4A6E",
    bold: true,
    align: "right",
    fontSize: 14,
  });
  days.forEach((d, idx) => {
    const w = idx === days.length - 1 ? rightAvailW - rightDayW * (days.length - 1) : rightDayW;
    drawCell(rightStartX + idx * rightDayW, y, w, rowH, `PEDIDO ${d.shortLabel}`, {
      bg: "#E2E8F0",
      color: "#0F172A",
      bold: true,
      align: "center",
      fontSize: 11,
    });
  });
  y += rowH;

  // Fila 2: PEDIDO + Valores diarios de pedido
  drawCell(padX, y, col0W, rowH, "PEDIDO (Confirmado)", {
    bg: "#FFFFFF",
    color: "#334155",
    bold: true,
    fontSize: 13,
  });
  drawCell(padX + col0W, y, leftValW, rowH, formatCurrency(weekly.weeklyOrdersTotal), {
    bg: "#FFFFFF",
    color: "#B45309",
    bold: true,
    align: "right",
    fontSize: 13,
  });
  days.forEach((d, idx) => {
    const w = idx === days.length - 1 ? rightAvailW - rightDayW * (days.length - 1) : rightDayW;
    const oVal = weekly.dailyOrdersTotals[d.dateStr] || 0;
    drawCell(rightStartX + idx * rightDayW, y, w, rowH, oVal > 0 ? formatCurrency(oVal) : "-", {
      bg: "#FFFFFF",
      color: oVal > 0 ? "#0F172A" : "#94A3B8",
      align: "right",
      fontSize: 12,
    });
  });
  y += rowH;

  // Fila 3: GANANCIA BRUTA + Billete/Moneda totales
  drawCell(padX, y, col0W, rowH, "GANANCIA BRUTA", {
    bg: "#DCFCE7",
    color: "#14532D",
    bold: true,
    fontSize: 13,
  });
  drawCell(padX + col0W, y, leftValW, rowH, formatCurrency(weekly.grossProfit), {
    bg: "#DCFCE7",
    color: weekly.grossProfit >= 0 ? "#14532D" : "#B91C1C",
    bold: true,
    align: "right",
    fontSize: 14,
  });
  drawCell(
    rightStartX,
    y,
    rightAvailW,
    rowH,
    `Total Billete: ${formatCurrency(weekly.weeklyBillsTotal)}   |   Total Moneda: ${formatCurrency(weekly.weeklyCoinsTotal)}`,
    { bg: "#F8FAFC", color: "#334155", bold: true, align: "center", fontSize: 12 }
  );
  y += rowH;

  // Fila 4: MARGEN BRUTO
  drawCell(padX, y, col0W, rowH, "MARGEN", {
    bg: "#FEF9C3",
    color: "#854D0E",
    bold: true,
    fontSize: 13,
  });
  drawCell(padX + col0W, y, leftValW, rowH, `${weekly.grossMarginPercent.toFixed(1)}%`, {
    bg: "#FEF9C3",
    color: "#854D0E",
    bold: true,
    align: "right",
    fontSize: 14,
  });
  drawCell(
    rightStartX,
    y,
    rightAvailW,
    rowH,
    `${weekly.confirmedOrdersCount} pedido(s) confirmado(s) en la semana`,
    { bg: "#FFFFFF", color: "#64748B", align: "center", fontSize: 12 }
  );
  y += rowH + 20;

  // Bloque 4: GASTOS SEMANALES Y UTILIDAD NETA FINAL
  drawCell(padX, y, tableW, rowH, "MÓDULO DE GASTOS SEMANALES Y UTILIDAD NETA", {
    bg: "#0F172A",
    color: "#FFFFFF",
    bold: true,
    align: "left",
    fontSize: 13,
  });
  y += rowH;

  const expCols = [
    { label: `Sueldo (${weekly.operatorName})`, val: weekly.expensesByCategory.sueldo },
    { label: "Gasolina", val: weekly.expensesByCategory.gasolina },
    { label: "Mantenimiento (Mtto)", val: weekly.expensesByCategory.mantenimiento },
    { label: "Otros Gastos", val: weekly.expensesByCategory.otros },
  ];

  const halfW = Math.floor(tableW / 2);
  expCols.forEach((item, idx) => {
    const isLeft = idx % 2 === 0;
    const rowY = y + Math.floor(idx / 2) * rowH;
    const xBase = isLeft ? padX : padX + halfW;
    const wBox = isLeft ? halfW : tableW - halfW;
    const labelW = Math.floor(wBox * 0.6);
    drawCell(xBase, rowY, labelW, rowH, item.label, {
      bg: "#FFFFFF",
      color: "#334155",
      bold: true,
      fontSize: 13,
    });
    drawCell(xBase + labelW, rowY, wBox - labelW, rowH, formatCurrency(item.val), {
      bg: "#FFFFFF",
      color: item.val > 0 ? "#B91C1C" : "#64748B",
      bold: true,
      align: "right",
      fontSize: 13,
    });
  });
  y += rowH * 2;

  // Fila Total Gastos + Utilidad Neta Final
  const leftHalfLabel = Math.floor(halfW * 0.6);
  drawCell(padX, y, leftHalfLabel, rowH + 6, "TOTAL GASTOS", {
    bg: "#FEE2E2",
    color: "#991B1B",
    bold: true,
    fontSize: 13,
  });
  drawCell(padX + leftHalfLabel, y, halfW - leftHalfLabel, rowH + 6, formatCurrency(weekly.totalExpenses), {
    bg: "#FEE2E2",
    color: "#991B1B",
    bold: true,
    align: "right",
    fontSize: 14,
  });

  const rightHalfW = tableW - halfW;
  const rightHalfLabel = Math.floor(rightHalfW * 0.58);
  const netPos = weekly.netProfitAfterExpenses >= 0;
  drawCell(padX + halfW, y, rightHalfLabel, rowH + 6, "UTILIDAD NETA FINAL", {
    bg: netPos ? "#DBEAFE" : "#FEE2E2",
    color: netPos ? "#1E3A8A" : "#991B1B",
    bold: true,
    fontSize: 13,
  });
  drawCell(
    padX + halfW + rightHalfLabel,
    y,
    rightHalfW - rightHalfLabel,
    rowH + 6,
    `${formatCurrency(weekly.netProfitAfterExpenses)} (${weekly.netMarginPercent.toFixed(1)}%)`,
    {
      bg: netPos ? "#DBEAFE" : "#FEE2E2",
      color: netPos ? "#1E3A8A" : "#991B1B",
      bold: true,
      align: "right",
      fontSize: 14,
    }
  );

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png", 1.0);
  });
}

export function exportWeeklyControlCSV(weekly: WeeklyControlData) {
  const dayHeaders = weekly.days.map((d) => `${d.label} (${d.dayNum})`);
  const lines: string[] = [];

  lines.push(`"CONTROL SEMANAL | Ventas - Pedidos - Ganancia - ${weekly.operatorName} (${weekly.weekLabel})"`);
  lines.push(["SUCURSAL / CONCEPTO", ...dayHeaders, "TOTAL SEMANA"].join(","));

  weekly.branchRows.forEach((br) => {
    lines.push(`"${br.branchName.toUpperCase()}"`);
    lines.push([
      "BILLETE",
      ...weekly.days.map((d) => (br.billsByDate[d.dateStr] || 0).toFixed(2)),
      br.weeklyBills.toFixed(2),
    ].join(","));
    lines.push([
      "MONEDA",
      ...weekly.days.map((d) => (br.coinsByDate[d.dateStr] || 0).toFixed(2)),
      br.weeklyCoins.toFixed(2),
    ].join(","));
    lines.push([
      "TOTAL",
      ...weekly.days.map((d) => (br.totalByDate[d.dateStr] || 0).toFixed(2)),
      br.weeklyTotal.toFixed(2),
    ].join(","));
  });

  lines.push("");
  lines.push(["CLIENTE", ...dayHeaders, "TOTAL SEMANA"].join(","));
  weekly.branchRows.forEach((br) => {
    lines.push([
      `"${br.branchName.toUpperCase()}"`,
      ...weekly.days.map((d) => (br.totalByDate[d.dateStr] || 0).toFixed(2)),
      br.weeklyTotal.toFixed(2),
    ].join(","));
  });
  lines.push([
    "TOTAL",
    ...weekly.days.map((d) => (weekly.dailySalesTotals[d.dateStr] || 0).toFixed(2)),
    weekly.weeklySalesTotal.toFixed(2),
  ].join(","));

  lines.push("");
  lines.push(["PEDIDO POR DÍA", ...dayHeaders, "TOTAL PEDIDOS"].join(","));
  lines.push([
    "PEDIDO CONFIRMADO",
    ...weekly.days.map((d) => (weekly.dailyOrdersTotals[d.dateStr] || 0).toFixed(2)),
    weekly.weeklyOrdersTotal.toFixed(2),
  ].join(","));

  lines.push("");
  lines.push(`VENTA SEMANAL,${weekly.weeklySalesTotal.toFixed(2)}`);
  lines.push(`TOTAL BILLETE,${weekly.weeklyBillsTotal.toFixed(2)}`);
  lines.push(`TOTAL MONEDA,${weekly.weeklyCoinsTotal.toFixed(2)}`);
  lines.push(`PEDIDO CONFIRMADO,${weekly.weeklyOrdersTotal.toFixed(2)}`);
  lines.push(`GANANCIA BRUTA,${weekly.grossProfit.toFixed(2)}`);
  lines.push(`MARGEN BRUTO,${weekly.grossMarginPercent.toFixed(1)}%`);

  lines.push("");
  lines.push("GASTOS SEMANALES,MONTO");
  lines.push(`"Sueldo ${weekly.operatorName}",${weekly.expensesByCategory.sueldo.toFixed(2)}`);
  lines.push(`Gasolina,${weekly.expensesByCategory.gasolina.toFixed(2)}`);
  lines.push(`Mantenimiento,${weekly.expensesByCategory.mantenimiento.toFixed(2)}`);
  lines.push(`Otros Gastos,${weekly.expensesByCategory.otros.toFixed(2)}`);
  lines.push(`TOTAL GASTOS,${weekly.totalExpenses.toFixed(2)}`);
  lines.push(`UTILIDAD NETA FINAL,${weekly.netProfitAfterExpenses.toFixed(2)}`);
  lines.push(`MARGEN NETO,${weekly.netMarginPercent.toFixed(1)}%`);

  const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + lines.join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  const safeOp = weekly.operatorName.replace(/\s+/g, "_");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `Control_Semanal_${safeOp}_${weekly.saturdayStr}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
