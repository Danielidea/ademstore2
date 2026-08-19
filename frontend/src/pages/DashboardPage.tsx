import { Header } from "../components/layout/Header";
import { useEffect, useState } from "react";
import { getDashboardStats } from "../services/api";
import { TrendingUp, DollarSign, Package, Users, Wallet } from "lucide-react";
import { formatCurrency } from "../utils/formatters";

export default function DashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    getDashboardStats()
      .then((statsData) => {
        setStats(statsData);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Dashboard error:", err);
        setError(err.message || "Erreur de chargement");
        setLoading(false);
      });
  }, []);

  return (
    <div>
      <Header title="Bonjour 👋" subtitle="Voici un aperçu de votre activité." />

      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-800">Erreur: {error}</p>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-600">Ventes aujourd'hui</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">{loading ? "..." : formatCurrency(stats?.today_revenue || "0")}</p>
            </div>
            <div className="rounded-lg bg-slate-100 p-3">
              <DollarSign className="h-6 w-6 text-slate-600" />
            </div>
          </div>
          <p className="mt-2 text-xs text-slate-500">Données en temps réel</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-600">Chiffre d'affaires</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">{loading ? "..." : formatCurrency(stats?.total_revenue || "0")}</p>
            </div>
            <div className="rounded-lg bg-slate-100 p-3">
              <TrendingUp className="h-6 w-6 text-slate-600" />
            </div>
          </div>
          <p className="mt-2 text-xs text-slate-500">Données en temps réel</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-600">Total encaissé</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">{loading ? "..." : formatCurrency(stats?.total_paid || "0")}</p>
            </div>
            <div className="rounded-lg bg-green-100 p-3">
              <Wallet className="h-6 w-6 text-green-600" />
            </div>
          </div>
          <p className="mt-2 text-xs text-slate-500">Données en temps réel</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-600">Produits</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {loading ? "..." : stats?.total_products || 0}
              </p>
            </div>
            <div className="rounded-lg bg-slate-100 p-3">
              <Package className="h-6 w-6 text-slate-600" />
            </div>
          </div>
          <p className="mt-2 text-xs text-slate-500">Données en temps réel</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-600">Clients</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {loading ? "..." : stats?.total_clients || 0}
              </p>
            </div>
            <div className="rounded-lg bg-slate-100 p-3">
              <Users className="h-6 w-6 text-slate-600" />
            </div>
          </div>
          <p className="mt-2 text-xs text-slate-500">Données en temps réel</p>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Activité récente</h2>
        <div className="mt-4">
          <p className="text-slate-600">Les ventes apparaîtront ici.</p>
        </div>
      </div>
    </div>
  );
}
