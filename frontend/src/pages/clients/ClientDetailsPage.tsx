import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Header } from "../../components/layout/Header";
import { Button } from "../../components/ui/Button";
import { Spinner } from "../../components/ui/Spinner";
import { ErrorMessage } from "../../components/ui/ErrorMessage";
import { getClient, getSales } from "../../services/api";
import { Client, Sale } from "../../types";
import { formatCurrency } from "../../utils/formatters";
import { ArrowLeft, Edit, Phone, CreditCard, ShoppingBag, Landmark } from "lucide-react";

export default function ClientDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [client, setClient] = useState<Client | null>(null);
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    setLoading(true);
    setError(null);

    Promise.all([getClient(parseInt(id)), getSales()])
      .then(([clientData, salesData]) => {
        setClient(clientData);
        setSales(salesData);
      })
      .catch((err) => {
        console.error(err);
        setError("Impossible de charger les détails du client.");
      })
      .finally(() => setLoading(false));
  }, [id]);

  // Calculate metrics
  const clientSales = sales.filter((sale) => sale.client_id === client?.id);

  const totalSpent = clientSales.reduce((sum, sale) => sum + parseFloat(sale.total_amount), 0);
  const totalPaid = clientSales.reduce((sum, sale) => sum + parseFloat(sale.amount_paid), 0);
  const totalRemaining = totalSpent - totalPaid;

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error || !client) {
    return (
      <div className="p-4">
        <ErrorMessage message={error || "Client non trouvé"} />
        <Button onClick={() => navigate("/clients")} className="mt-4">
          <ArrowLeft className="mr-2 h-4 w-4" /> Retour aux clients
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate("/clients")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <Header title={client.name} subtitle={`Client ID: ${client.id}`} />
        </div>
        <Button onClick={() => navigate(`/clients/${client.id}/edit`)}>
          <Edit className="mr-2 h-4 w-4" /> Modifier
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* Contact info card */}
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Informations de contact</h3>
            <div className="flex items-center gap-3 text-slate-700">
              <Phone className="h-5 w-5 text-slate-400" />
              <span>{client.phone ? client.phone : "Aucun numéro renseigné"}</span>
            </div>
          </div>
          <div className="mt-8 pt-4 border-t border-slate-100 text-xs text-slate-500">
            Enregistré le : {new Date(client.created_at).toLocaleDateString("fr-FR")}
          </div>
        </div>

        {/* Stats */}
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between">
            <div className="flex items-center gap-2 text-slate-500 mb-2">
              <ShoppingBag className="h-4 w-4 text-blue-500" />
              <span className="text-xs font-medium">Total Achats</span>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{formatCurrency(totalSpent)}</p>
              <p className="text-xs text-slate-400 mt-1">{clientSales.length} facture(s)</p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between">
            <div className="flex items-center gap-2 text-slate-500 mb-2">
              <Landmark className="h-4 w-4 text-green-500" />
              <span className="text-xs font-medium">Total Réglé</span>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{formatCurrency(totalPaid)}</p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between">
            <div className="flex items-center gap-2 text-slate-500 mb-2">
              <CreditCard className="h-4 w-4 text-amber-500" />
              <span className="text-xs font-medium">Reste à payer</span>
            </div>
            <div>
              <p className={`text-2xl font-bold ${totalRemaining > 0 ? "text-amber-600" : "text-slate-900"}`}>
                {formatCurrency(totalRemaining)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Purchase History */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Historique d'achats</h3>
        {clientSales.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">Aucun achat enregistré pour ce client.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600">
                  <th className="px-4 py-2 text-left">Facture</th>
                  <th className="px-4 py-2 text-left">Date</th>
                  <th className="px-4 py-2 text-center">Statut</th>
                  <th className="px-4 py-2 text-right">Montant Total</th>
                  <th className="px-4 py-2 text-right">Reste à payer</th>
                </tr>
              </thead>
              <tbody>
                {clientSales.map((sale) => {
                  const remaining = parseFloat(sale.total_amount) - parseFloat(sale.amount_paid);
                  return (
                    <tr key={sale.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-blue-600">
                        <Link to={`/sales/${sale.id}`}>{sale.invoice_number}</Link>
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {new Date(sale.sale_date).toLocaleDateString("fr-FR")}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                            sale.status === "paid"
                              ? "bg-green-100 text-green-800"
                              : sale.status === "partially_paid"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {sale.status === "paid" ? "Payé" : sale.status === "partially_paid" ? "Partiel" : "Impayé"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-900">
                        {formatCurrency(sale.total_amount)}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-600">
                        {formatCurrency(remaining)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
