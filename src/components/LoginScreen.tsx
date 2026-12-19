"use client";

import { useState } from "react";
import { Lock, User, ArrowRight, AlertCircle, Package, Eye, EyeOff } from "lucide-react";
import { useRepartidorStore } from "@/store/useRepartidorStore";

export function LoginScreen() {
  const { login } = useRepartidorStore();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!username.trim() || !password) {
      setError("Ingresa tu usuario y contraseña.");
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      const ok = login(username, password);
      if (!ok) {
        setError("Usuario o contraseña incorrectos.");
      }
      setIsLoading(false);
    }, 180);
  };

  return (
    <div
      className="min-h-[100dvh] w-full flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 p-4"
      style={{
        paddingTop: "calc(env(safe-area-inset-top) + 1rem)",
        paddingBottom: "calc(env(safe-area-inset-bottom) + 1rem)",
      }}
    >
      <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden">
        <div className="px-6 pt-8 pb-5 text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-primary text-white flex items-center justify-center shadow-lg shadow-primary/30">
            <Package className="w-7 h-7" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
              Vending BAM · Ruta
            </p>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              App Repartidor
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Inicia sesión para ver tus pedidos, ventas y reportes.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="px-6 pb-8 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              Usuario
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                placeholder="Tu usuario"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full h-12 pl-10 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-base font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40"
                autoFocus
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              Contraseña
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-12 pl-10 pr-11 rounded-xl bg-slate-50 border border-slate-200 text-base font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Mostrar u ocultar contraseña"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-12 rounded-xl bg-primary hover:bg-primary/90 disabled:opacity-60 text-white font-black text-base shadow-lg shadow-primary/25 flex items-center justify-center gap-2 transition-all cursor-pointer mt-2"
          >
            {isLoading ? "Validando..." : "Ingresar"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
