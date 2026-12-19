"use client";

import { useState, useEffect } from "react";
import { Wallet, Fuel, Wrench, Receipt, Trash2, Calendar, Plus, Pencil, Check } from "lucide-react";
import {
  ExpenseCategory,
  ExpenseRecord,
} from "@/store/useRepartidorStore";
import {
  EXPENSE_CATEGORY_LABELS,
  getOffsetDateYYYYMMDD,
  getWeekStartSaturday,
  toLocalYYYYMMDD,
  formatWeekRangeLabel,
} from "@/lib/weekUtils";
import { formatCurrency } from "@/lib/whatsapp";

type Props = {
  operatorId: string;
  operatorName: string;
  expenses: ExpenseRecord[];
  allOperatorExpenses?: ExpenseRecord[];
  defaultDate?: string;
  onAddExpense: (expense: Omit<ExpenseRecord, "id">) => void;
  onUpdateExpenseDate?: (id: string, newDate: string) => void;
  onDeleteExpense: (id: string) => void;
};

const CATEGORIES: Array<{
  id: ExpenseCategory;
  label: string;
  icon: typeof Wallet;
  color: string;
}> = [
  { id: "sueldo", label: "Sueldo", icon: Wallet, color: "bg-indigo-600 text-white border-indigo-600" },
  { id: "gasolina", label: "Gasolina", icon: Fuel, color: "bg-amber-600 text-white border-amber-600" },
  { id: "mantenimiento", label: "Mtto", icon: Wrench, color: "bg-rose-600 text-white border-rose-600" },
  { id: "otros", label: "Otros", icon: Receipt, color: "bg-slate-800 text-white border-slate-800" },
];

export function ExpensesSection({
  operatorId,
  operatorName,
  expenses,
  allOperatorExpenses,
  defaultDate,
  onAddExpense,
  onUpdateExpenseDate,
  onDeleteExpense,
}: Props) {
  const [category, setCategory] = useState<ExpenseCategory>("gasolina");
  const [date, setDate] = useState(defaultDate || getOffsetDateYYYYMMDD(0));
  const [concept, setConcept] = useState("");
  const [amount, setAmount] = useState("");
  const [editingDateId, setEditingDateId] = useState<string | null>(null);
  const [editingDateVal, setEditingDateVal] = useState("");
  const [showAllDates, setShowAllDates] = useState(false);

  useEffect(() => {
    if (defaultDate) {
      setDate(defaultDate);
    }
  }, [defaultDate]);

  const displayedExpenses =
    showAllDates && allOperatorExpenses ? allOperatorExpenses : expenses;
  const otherWeeksCount =
    allOperatorExpenses ? Math.max(0, allOperatorExpenses.length - expenses.length) : 0;

  const today = getOffsetDateYYYYMMDD(0);
  const yesterday = getOffsetDateYYYYMMDD(-1);

  const handleSave = () => {
    const val = parseFloat(amount);
    if (isNaN(val) || val <= 0) return;
    onAddExpense({
      date,
      operatorId,
      category,
      concept: concept.trim() || undefined,
      amount: val,
    });
    setAmount("");
    setConcept("");
  };

  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);

  return (
    <div className="bg-white rounded-2xl p-4 border border-rose-200 shadow-xs space-y-3.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h2 className="text-base font-black text-slate-900 flex items-center gap-1.5">
            <Wallet className="w-4 h-4 text-rose-600" /> Módulo de Gastos ({operatorName})
          </h2>
          <p className="text-[11px] text-slate-500">
            Registra sueldo del operador, gasolina, mantenimiento y otros gastos de la ruta.
          </p>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-bold uppercase text-rose-600">Total Gastos</p>
          <p className="text-base font-black text-rose-700">{formatCurrency(totalExpenses)}</p>
        </div>
      </div>

      {/* Fecha rápida */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          onClick={() => setDate(today)}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
            date === today
              ? "bg-slate-900 text-white border-slate-900"
              : "bg-slate-50 text-slate-700 border-slate-200"
          }`}
        >
          Hoy
        </button>
        <button
          type="button"
          onClick={() => setDate(yesterday)}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
            date === yesterday
              ? "bg-slate-900 text-white border-slate-900"
              : "bg-slate-50 text-slate-700 border-slate-200"
          }`}
        >
          Ayer
        </button>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="h-9 px-2 rounded-lg text-xs bg-slate-50 border border-slate-200 font-semibold flex-1 min-w-[130px] sm:flex-none sm:ml-auto"
        />
      </div>
      <p className="text-[11px] text-slate-500 -mt-1.5">
        Entra en la semana:{" "}
        <strong className="text-rose-700">
          {formatWeekRangeLabel(toLocalYYYYMMDD(getWeekStartSaturday(date)))}
        </strong>
      </p>

      {/* Categorías */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`py-2 px-2 rounded-xl border text-xs font-bold flex items-center sm:flex-col justify-center gap-1.5 sm:gap-1 transition-all cursor-pointer ${
                active
                  ? `${cat.color} shadow-xs`
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="text-xs sm:text-[11px] truncate">{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Concepto y Monto */}
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
        <input
          type="text"
          placeholder={
            category === "sueldo"
              ? `Ej. Sueldo semanal ${operatorName}`
              : category === "gasolina"
                ? "Ej. Gasolina camioneta"
                : category === "mantenimiento"
                  ? "Ej. Refacción / servicio máquina"
                  : "Concepto (casetas, estacionamiento...)"
          }
          value={concept}
          onChange={(e) => setConcept(e.target.value)}
          className="sm:col-span-3 w-full min-w-0 h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-rose-400"
        />
        <div className="sm:col-span-2 flex gap-2">
          <input
            type="number"
            inputMode="decimal"
            placeholder="$ Monto"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="flex-1 min-w-0 h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base font-black text-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-400"
          />
          <button
            type="button"
            onClick={handleSave}
            disabled={!amount || Number(amount) <= 0}
            className="h-11 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white font-black text-xs flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Agregar
          </button>
        </div>
      </div>

      {/* Aviso si hay gastos en otras semanas */}
      {allOperatorExpenses && otherWeeksCount > 0 && (
        <div className="flex items-center justify-between gap-2 text-[11px] bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
          <span className="text-slate-600">
            Hay <strong>{otherWeeksCount}</strong> gasto(s) en otra(s) fecha(s).
          </span>
          <button
            type="button"
            onClick={() => setShowAllDates((v) => !v)}
            className="text-primary font-bold hover:underline cursor-pointer shrink-0"
          >
            {showAllDates ? "Solo esta semana" : "Ver todos"}
          </button>
        </div>
      )}

      {/* Lista de gastos */}
      {displayedExpenses.length > 0 && (
        <div className="pt-2 border-t border-slate-100 divide-y divide-slate-100 max-h-56 overflow-y-auto">
          {displayedExpenses.map((exp) => (
            <div key={exp.id} className="py-2 flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-900 truncate">
                  {EXPENSE_CATEGORY_LABELS[exp.category]}
                  {exp.concept ? ` — ${exp.concept}` : ""}
                </p>
                {editingDateId === exp.id ? (
                  <div className="flex items-center gap-1.5 mt-1">
                    <input
                      type="date"
                      value={editingDateVal}
                      onChange={(e) => setEditingDateVal(e.target.value)}
                      className="h-7 px-2 rounded-md border border-slate-300 text-xs font-semibold bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (editingDateVal && onUpdateExpenseDate) {
                          onUpdateExpenseDate(exp.id, editingDateVal);
                        }
                        setEditingDateId(null);
                      }}
                      className="h-7 px-2 rounded-md bg-emerald-600 text-white text-xs font-bold flex items-center cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (!onUpdateExpenseDate) return;
                      setEditingDateId(exp.id);
                      setEditingDateVal(exp.date.includes("T") ? exp.date.split("T")[0] : exp.date);
                    }}
                    className="text-[11px] text-slate-500 hover:text-primary flex items-center gap-1 cursor-pointer mt-0.5"
                    title="Cambiar fecha del gasto"
                  >
                    <Calendar className="w-3 h-3" /> {exp.date}
                    {onUpdateExpenseDate && <Pencil className="w-2.5 h-2.5 opacity-60" />}
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-sm font-black text-rose-600">
                  -{formatCurrency(exp.amount)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(`¿Eliminar gasto de ${formatCurrency(exp.amount)}?`)) {
                      onDeleteExpense(exp.id);
                    }
                  }}
                  className="p-1.5 text-slate-400 hover:text-red-600 rounded-md hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
