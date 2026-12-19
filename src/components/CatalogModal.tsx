"use client";

import { useState } from "react";
import { X, Phone, Package, Store, Plus, RefreshCw, Pencil, Check, UserPlus, Trash2 } from "lucide-react";
import { useRepartidorStore } from "@/store/useRepartidorStore";

type Props = {
  operatorId: string;
  isAdmin?: boolean;
  onClose: () => void;
};

export function CatalogModal({ operatorId, isAdmin = false, onClose }: Props) {
  const {
    products,
    branches,
    operators,
    contacts,
    setContacts,
    addProduct,
    updateProduct,
    addBranch,
    deleteBranch,
    addOperator,
    setSelectedOperatorId,
    syncCatalog,
  } = useRepartidorStore();

  const [tab, setTab] = useState<"contacts" | "products" | "branches">("contacts");
  const [buyerPhone, setBuyerPhone] = useState(contacts.buyerPhone || "");
  const [bossPhone, setBossPhone] = useState(contacts.bossPhone || "");
  const [savedNotice, setSavedNotice] = useState("");
  const [syncing, setSyncing] = useState(false);

  const [prodSearch, setProdSearch] = useState("");
  const [newProd, setNewProd] = useState({
    name: "",
    category: "Bebidas",
    packageType: "Paquete",
    piecesPerPack: "12",
    cost: "",
  });
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [editCost, setEditCost] = useState("");
  const [editPieces, setEditPieces] = useState("");

  const [newBranchName, setNewBranchName] = useState("");
  const [newOperatorName, setNewOperatorName] = useState("");

  const flash = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(""), 3000);
  };

  const handleSaveContacts = () => {
    setContacts({ buyerPhone: buyerPhone.trim(), bossPhone: bossPhone.trim() });
    flash("Números de WhatsApp guardados.");
  };

  const handleSyncFromVending = async () => {
    setSyncing(true);
    try {
      const res = await fetch("/api/catalog");
      const json = await res.json();
      if (json.success) {
        const changes = syncCatalog({
          products: json.products,
          branches: json.branches,
          operators: json.operators,
        });
        flash(
          changes > 0
            ? `Catálogo actualizado (${changes} cambio(s) sincronizados desde Vending BAM).`
            : "Tu catálogo ya está al día con Vending BAM."
        );
      }
    } catch {
      flash("Error al sincronizar catálogo.");
    } finally {
      setSyncing(false);
    }
  };

  const handleAddProduct = () => {
    const costNum = parseFloat(newProd.cost);
    const pcsNum = Math.max(1, parseInt(newProd.piecesPerPack) || 1);
    if (!newProd.name.trim() || isNaN(costNum) || costNum <= 0) return;

    addProduct({
      sku: String(products.length + 1),
      name: newProd.name.trim(),
      category: newProd.category,
      packageType: newProd.packageType,
      piecesPerPack: pcsNum,
      cost: costNum,
      status: "Activo",
    });
    setNewProd({ name: "", category: "Bebidas", packageType: "Paquete", piecesPerPack: "12", cost: "" });
    flash("Producto agregado.");
  };

  const handleSaveEditProduct = (id: string) => {
    const c = parseFloat(editCost);
    const p = Math.max(1, parseInt(editPieces) || 1);
    if (!isNaN(c) && c >= 0) {
      updateProduct(id, { cost: c, piecesPerPack: p });
      flash("Costo actualizado.");
    }
    setEditingProdId(null);
  };

  const handleAddBranch = () => {
    if (!newBranchName.trim()) return;
    addBranch({ name: newBranchName.trim(), operatorId, status: "Activo" });
    setNewBranchName("");
    flash("Sucursal agregada.");
  };

  const handleAddOperator = () => {
    if (!newOperatorName.trim()) return;
    addOperator(newOperatorName.trim());
    setNewOperatorName("");
    flash("Repartidor agregado y seleccionado.");
  };

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(prodSearch.toLowerCase()) ||
      p.category.toLowerCase().includes(prodSearch.toLowerCase())
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <div className="bg-white w-full sm:max-w-xl max-h-[88dvh] rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="px-4 py-3.5 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div>
            <p className="text-[11px] text-blue-300 font-bold uppercase tracking-wider">Ajustes Rápidos</p>
            <h3 className="text-base font-bold">WhatsApp, Productos y Sucursales</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/10 text-slate-300 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 shrink-0">
          <button
            type="button"
            onClick={() => setTab("contacts")}
            className={`py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
              tab === "contacts" ? "border-primary text-primary bg-white" : "border-transparent text-slate-600"
            }`}
          >
            <Phone className="w-3.5 h-3.5" /> WhatsApp
          </button>
          <button
            type="button"
            onClick={() => setTab("products")}
            className={`py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
              tab === "products" ? "border-primary text-primary bg-white" : "border-transparent text-slate-600"
            }`}
          >
            <Package className="w-3.5 h-3.5" /> Productos ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("branches")}
            className={`py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
              tab === "branches" ? "border-primary text-primary bg-white" : "border-transparent text-slate-600"
            }`}
          >
            <Store className="w-3.5 h-3.5" /> Rutas ({branches.length})
          </button>
        </div>

        {savedNotice && (
          <div className="mx-4 mt-3 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
            {savedNotice}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {tab === "contacts" && (
            <>
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    WhatsApp de quien hace las compras
                  </label>
                  <input
                    type="tel"
                    placeholder="Ej. 8112345678 (opcional)"
                    value={buyerPhone}
                    onChange={(e) => setBuyerPhone(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Si lo dejas vacío, WhatsApp abrirá tu lista de contactos para elegir a quién enviarlo.
                  </p>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    WhatsApp del Jefe (para enviar el reporte y diagrama)
                  </label>
                  <input
                    type="tel"
                    placeholder="Ej. 8112345678 (opcional)"
                    value={bossPhone}
                    onChange={(e) => setBossPhone(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleSaveContacts}
                  className="w-full h-10 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-sm cursor-pointer"
                >
                  Guardar Números
                </button>
              </div>

              <div className="pt-4 border-t border-slate-200 space-y-2">
                <p className="text-xs font-bold text-slate-700">Sincronizar precios con Vending BAM</p>
                <p className="text-xs text-slate-500">
                  Actualiza costos o productos nuevos desde tu respaldo más reciente sin borrar tus pedidos locales.
                </p>
                <button
                  type="button"
                  onClick={handleSyncFromVending}
                  disabled={syncing}
                  className="w-full h-10 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`} />
                  {syncing ? "Sincronizando..." : "Actualizar Catálogo desde Vending BAM"}
                </button>
              </div>
            </>
          )}

          {tab === "products" && (
            <div className="space-y-4">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <p className="text-xs font-bold text-slate-800 flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5 text-primary" /> Agregar Producto Rápido
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    placeholder="Nombre del producto"
                    value={newProd.name}
                    onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                    className="col-span-2 h-9 px-3 rounded-lg bg-white border border-slate-200 text-sm"
                  />
                  <input
                    placeholder="Categoría (Bebidas, Snacks...)"
                    value={newProd.category}
                    onChange={(e) => setNewProd({ ...newProd, category: e.target.value })}
                    className="h-9 px-2.5 rounded-lg bg-white border border-slate-200 text-xs"
                  />
                  <input
                    type="number"
                    placeholder="Piezas por paquete"
                    value={newProd.piecesPerPack}
                    onChange={(e) => setNewProd({ ...newProd, piecesPerPack: e.target.value })}
                    className="h-9 px-2.5 rounded-lg bg-white border border-slate-200 text-xs"
                  />
                  <input
                    type="number"
                    placeholder="Costo por paquete ($)"
                    value={newProd.cost}
                    onChange={(e) => setNewProd({ ...newProd, cost: e.target.value })}
                    className="h-9 px-2.5 rounded-lg bg-white border border-slate-200 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddProduct}
                    disabled={!newProd.name.trim() || !newProd.cost}
                    className="h-9 rounded-lg bg-primary disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                  >
                    Agregar
                  </button>
                </div>
              </div>

              <input
                type="search"
                placeholder="Buscar producto para editar costo..."
                value={prodSearch}
                onChange={(e) => setProdSearch(e.target.value)}
                className="w-full h-9 px-3 rounded-lg bg-white border border-slate-200 text-sm"
              />

              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {filteredProducts.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 bg-white"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{p.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {p.category} · {p.piecesPerPack} pz/{p.packageType || "paq"}
                      </p>
                    </div>
                    {editingProdId === p.id ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <input
                          type="number"
                          value={editCost}
                          onChange={(e) => setEditCost(e.target.value)}
                          className="w-20 h-8 px-2 rounded-md border border-slate-300 text-xs"
                          placeholder="Costo $"
                        />
                        <input
                          type="number"
                          value={editPieces}
                          onChange={(e) => setEditPieces(e.target.value)}
                          className="w-14 h-8 px-2 rounded-md border border-slate-300 text-xs"
                          placeholder="Pz"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveEditProduct(p.id)}
                          className="h-8 w-8 rounded-md bg-emerald-600 text-white flex items-center justify-center cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-black text-slate-800">${p.cost.toFixed(2)}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProdId(p.id);
                            setEditCost(String(p.cost));
                            setEditPieces(String(p.piecesPerPack));
                          }}
                          className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 hover:text-primary cursor-pointer"
                          title="Editar costo y piezas"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "branches" && (
            <div className="space-y-4">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <p className="text-xs font-bold text-slate-800">Agregar Sucursal a tu Ruta Actual</p>
                <div className="flex gap-2">
                  <input
                    placeholder="Nombre de la sucursal"
                    value={newBranchName}
                    onChange={(e) => setNewBranchName(e.target.value)}
                    className="flex-1 h-9 px-3 rounded-lg bg-white border border-slate-200 text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleAddBranch}
                    disabled={!newBranchName.trim()}
                    className="px-3 h-9 rounded-lg bg-primary disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Agregar
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-bold text-slate-600">
                  {isAdmin
                    ? `Sucursales Registradas (${branches.length})`
                    : `Mis Sucursales (${branches.filter((b) => (b.operatorId || "z6kdezc30") === operatorId).length})`}
                </p>
                <div className="grid grid-cols-2 gap-2 max-h-44 overflow-y-auto">
                  {(isAdmin
                    ? branches
                    : branches.filter((b) => (b.operatorId || "z6kdezc30") === operatorId)
                  ).map((b) => {
                    const op = operators.find((o) => o.id === (b.operatorId || "z6kdezc30"));
                    return (
                      <div
                        key={b.id}
                        className="p-2 rounded-lg border border-slate-200 bg-white flex items-center justify-between gap-1"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">{b.name}</p>
                          <p className="text-[10px] text-slate-500 truncate">{op?.name || "Sin asignar"}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`¿Eliminar la sucursal ${b.name}?`)) deleteBranch(b.id);
                          }}
                          className="p-1 text-slate-400 hover:text-red-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {isAdmin && (
                <div className="pt-3 border-t border-slate-200 space-y-2">
                  <p className="text-xs font-bold text-slate-800 flex items-center gap-1">
                    <UserPlus className="w-3.5 h-3.5 text-primary" /> Agregar Nuevo Repartidor
                  </p>
                  <div className="flex gap-2">
                    <input
                      placeholder="Nombre del repartidor"
                      value={newOperatorName}
                      onChange={(e) => setNewOperatorName(e.target.value)}
                      className="flex-1 h-9 px-3 rounded-lg bg-white border border-slate-200 text-sm"
                    />
                    <button
                      type="button"
                      onClick={handleAddOperator}
                      disabled={!newOperatorName.trim()}
                      className="px-4 h-9 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-xs font-bold cursor-pointer"
                    >
                      Crear
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {operators.map((op) => (
                      <button
                        key={op.id}
                        type="button"
                        onClick={() => setSelectedOperatorId(op.id)}
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                          op.id === operatorId
                            ? "bg-primary text-white border-primary"
                            : "bg-slate-50 text-slate-700 border-slate-200"
                        }`}
                      >
                        {op.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
