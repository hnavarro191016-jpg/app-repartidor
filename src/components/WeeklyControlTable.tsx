"use client";

import { WeeklyControlData } from "@/lib/weekUtils";
import { formatCurrency } from "@/lib/whatsapp";

type Props = {
  weekly: WeeklyControlData;
};

export function WeeklyControlTable({ weekly }: Props) {
  const { days, branchRows } = weekly;

  return (
    <div className="w-full max-w-full bg-white rounded-2xl border border-slate-300 shadow-xs overflow-hidden">
      {/* Encabezado estilo Excel */}
      <div className="bg-slate-200 border-b border-slate-300 px-3 py-2.5 text-center">
        <p className="text-xs sm:text-sm font-black tracking-wide text-slate-900 uppercase">
          CONTROL SEMANAL | Ventas · Pedidos · Ganancia
        </p>
        <p className="text-[11px] font-semibold text-slate-600">
          {weekly.operatorName} · Semana {weekly.weekLabel}
        </p>
        <p className="sm:hidden text-[10px] font-bold text-primary mt-1">
          ← Desliza la tabla hacia los lados para ver todos los días →
        </p>
      </div>

      {/* Tabla 1: Billete / Moneda / Total por sucursal */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse min-w-[640px]">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-300">
              <th className="text-left px-2.5 py-2 font-black text-slate-700 border-r border-slate-200 w-32 sticky left-0 bg-slate-50 z-10">
                SUCURSAL
              </th>
              {days.map((d) => (
                <th
                  key={d.dateStr}
                  className="text-center px-2 py-2 font-black text-slate-800 border-r border-slate-200"
                >
                  <div>{d.label}</div>
                  <div className="text-[10px] font-medium text-slate-500">{d.dayNum}</div>
                </th>
              ))}
              <th className="text-right px-2.5 py-2 font-black text-slate-900 bg-slate-100">
                TOTAL SEM
              </th>
            </tr>
          </thead>

          <tbody>
            {branchRows.map((br) => (
              <FragmentBlock key={br.branchId} br={br} days={days} />
            ))}
          </tbody>
        </table>
      </div>

      {/* Tabla 2: Resumen consolidado por CLIENTE */}
      <div className="overflow-x-auto border-t-4 border-slate-200">
        <table className="w-full text-xs border-collapse min-w-[640px]">
          <thead>
            <tr className="bg-[#1E3A5F] text-white">
              <th className="text-left px-2.5 py-2 font-black border-r border-slate-600 w-32 sticky left-0 bg-[#1E3A5F] z-10">
                CLIENTE
              </th>
              {days.map((d) => (
                <th key={d.dateStr} className="text-center px-2 py-2 font-black border-r border-slate-600">
                  {d.label}
                </th>
              ))}
              <th className="text-right px-2.5 py-2 font-black">TOTAL</th>
            </tr>
          </thead>
          <tbody>
            {branchRows.map((br) => (
              <tr key={br.branchId} className="border-b border-slate-200">
                <td className="px-2.5 py-1.5 font-bold text-slate-800 border-r border-slate-200 sticky left-0 bg-white">
                  {br.branchName.toUpperCase()}
                </td>
                {days.map((d) => {
                  const val = br.totalByDate[d.dateStr] || 0;
                  return (
                    <td
                      key={d.dateStr}
                      className={`px-2 py-1.5 text-right border-r border-slate-200 ${
                        val > 0 ? "text-slate-900 font-semibold" : "text-slate-400"
                      }`}
                    >
                      {formatCurrency(val)}
                    </td>
                  );
                })}
                <td className="px-2.5 py-1.5 text-right font-black text-slate-900 bg-slate-50">
                  {formatCurrency(br.weeklyTotal)}
                </td>
              </tr>
            ))}

            {/* Fila TOTAL clientes */}
            <tr className="bg-emerald-100/90 border-t-2 border-emerald-300 font-black text-emerald-950">
              <td className="px-2.5 py-2 border-r border-emerald-200 sticky left-0 bg-emerald-100">
                TOTAL
              </td>
              {days.map((d) => (
                <td key={d.dateStr} className="px-2 py-2 text-right border-r border-emerald-200">
                  {formatCurrency(weekly.dailySalesTotals[d.dateStr] || 0)}
                </td>
              ))}
              <td className="px-2.5 py-2 text-right bg-emerald-200/80 text-sm">
                {formatCurrency(weekly.weeklySalesTotal)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Bloque 3: Venta Semanal / Pedido / Ganancia / Margen + Pedido por Día */}
      <div className="border-t-4 border-slate-200 grid grid-cols-1 md:grid-cols-12">
        {/* Resumen izquierdo */}
        <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-slate-200 divide-y divide-slate-200 text-xs">
          <div className="flex items-center justify-between px-3 py-2 bg-sky-50 font-black text-sky-950">
            <span>VENTA SEMANAL</span>
            <span className="text-sm">{formatCurrency(weekly.weeklySalesTotal)}</span>
          </div>
          <div className="flex items-center justify-between px-3 py-1.5 bg-slate-50/70 text-[11px] text-slate-600 font-semibold">
            <span>Billete / Moneda</span>
            <span>
              {formatCurrency(weekly.weeklyBillsTotal)} / {formatCurrency(weekly.weeklyCoinsTotal)}
            </span>
          </div>
          <div className="flex items-center justify-between px-3 py-2 bg-white font-bold text-slate-800">
            <span>PEDIDO (Real)</span>
            <span className="text-amber-700">{formatCurrency(weekly.weeklyOrdersTotal)}</span>
          </div>
          <div className="flex items-center justify-between px-3 py-2 bg-emerald-100/80 font-black text-emerald-950">
            <span>GANANCIA BRUTA</span>
            <span className={`text-sm ${weekly.grossProfit < 0 ? "text-red-700" : ""}`}>
              {formatCurrency(weekly.grossProfit)}
            </span>
          </div>
          <div className="flex items-center justify-between px-3 py-2 bg-amber-100/70 font-black text-amber-950">
            <span>MARGEN</span>
            <span className="text-sm">{weekly.grossMarginPercent.toFixed(1)}%</span>
          </div>
        </div>

        {/* Pedidos por día (derecha) */}
        <div className="md:col-span-7 overflow-x-auto">
          <table className="w-full text-xs border-collapse min-w-[380px]">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200">
                <th className="px-2 py-2 text-left font-black text-slate-700 border-r border-slate-200">
                  PEDIDO
                </th>
                {days.map((d) => (
                  <th
                    key={d.dateStr}
                    className="px-2 py-2 text-center font-bold text-slate-700 border-r border-slate-200 last:border-r-0"
                  >
                    {d.shortLabel}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-slate-200">
                <td className="px-2 py-2.5 font-bold text-slate-600 border-r border-slate-200">
                  Real
                </td>
                {days.map((d) => {
                  const val = weekly.dailyOrdersTotals[d.dateStr] || 0;
                  return (
                    <td
                      key={d.dateStr}
                      className={`px-2 py-2.5 text-right border-r border-slate-200 last:border-r-0 ${
                        val > 0 ? "font-bold text-slate-900" : "text-slate-400"
                      }`}
                    >
                      {val > 0 ? formatCurrency(val) : "-"}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>

          {/* Resumen de Gastos y Utilidad Neta Final */}
          <div className="p-3 bg-slate-50/70 space-y-1.5 text-xs">
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
              Gastos de la Semana y Resultado Neto
            </p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1">
              <div className="flex justify-between">
                <span className="text-slate-600">Sueldo {weekly.operatorName}:</span>
                <span className="font-bold text-rose-700">
                  {formatCurrency(weekly.expensesByCategory.sueldo)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Gasolina:</span>
                <span className="font-bold text-rose-700">
                  {formatCurrency(weekly.expensesByCategory.gasolina)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Mantenimiento:</span>
                <span className="font-bold text-rose-700">
                  {formatCurrency(weekly.expensesByCategory.mantenimiento)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Otros gastos:</span>
                <span className="font-bold text-rose-700">
                  {formatCurrency(weekly.expensesByCategory.otros)}
                </span>
              </div>
            </div>

            <div className="pt-2 mt-1 border-t border-slate-200 flex items-center justify-between gap-2 flex-wrap">
              <span className="font-bold text-rose-700">
                Total Gastos: {formatCurrency(weekly.totalExpenses)}
              </span>
              <span
                className={`px-2.5 py-1 rounded-lg font-black text-xs ${
                  weekly.netProfitAfterExpenses >= 0
                    ? "bg-blue-100 text-blue-900"
                    : "bg-red-100 text-red-800"
                }`}
              >
                Utilidad Neta: {formatCurrency(weekly.netProfitAfterExpenses)} (
                {weekly.netMarginPercent.toFixed(1)}%)
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function FragmentBlock({
  br,
  days,
}: {
  br: WeeklyControlData["branchRows"][number];
  days: WeeklyControlData["days"];
}) {
  return (
    <>
      <tr className="bg-[#2B6CB0] text-white">
        <td
          colSpan={days.length + 2}
          className="px-2.5 py-1.5 font-black uppercase tracking-wide text-[11px]"
        >
          {br.branchName}
        </td>
      </tr>
      <tr className="border-b border-slate-200">
        <td className="px-2.5 py-1.5 font-semibold text-slate-600 border-r border-slate-200 sticky left-0 bg-white">
          BILLETE
        </td>
        {days.map((d) => {
          const val = br.billsByDate[d.dateStr] || 0;
          return (
            <td
              key={d.dateStr}
              className={`px-2 py-1.5 text-right border-r border-slate-200 ${
                val > 0 ? "text-slate-800" : "text-slate-300"
              }`}
            >
              {val > 0 ? formatCurrency(val) : ""}
            </td>
          );
        })}
        <td className="px-2.5 py-1.5 text-right font-bold text-slate-800 bg-slate-50">
          {formatCurrency(br.weeklyBills)}
        </td>
      </tr>
      <tr className="border-b border-slate-200">
        <td className="px-2.5 py-1.5 font-semibold text-slate-600 border-r border-slate-200 sticky left-0 bg-white">
          MONEDA
        </td>
        {days.map((d) => {
          const val = br.coinsByDate[d.dateStr] || 0;
          return (
            <td
              key={d.dateStr}
              className={`px-2 py-1.5 text-right border-r border-slate-200 ${
                val > 0 ? "text-slate-800" : "text-slate-300"
              }`}
            >
              {val > 0 ? formatCurrency(val) : ""}
            </td>
          );
        })}
        <td className="px-2.5 py-1.5 text-right font-bold text-slate-800 bg-slate-50">
          {formatCurrency(br.weeklyCoins)}
        </td>
      </tr>
      <tr className="bg-emerald-50 border-b border-slate-300 font-black text-emerald-950">
        <td className="px-2.5 py-1.5 border-r border-emerald-200 sticky left-0 bg-emerald-50">
          TOTAL
        </td>
        {days.map((d) => {
          const val = br.totalByDate[d.dateStr] || 0;
          return (
            <td key={d.dateStr} className="px-2 py-1.5 text-right border-r border-emerald-200">
              {formatCurrency(val)}
            </td>
          );
        })}
        <td className="px-2.5 py-1.5 text-right bg-emerald-100">
          {formatCurrency(br.weeklyTotal)}
        </td>
      </tr>
    </>
  );
}
