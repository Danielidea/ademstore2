import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Header } from "../../components/layout/Header";
import { Button } from "../../components/ui/Button";
import { Spinner } from "../../components/ui/Spinner";
import { ErrorMessage } from "../../components/ui/ErrorMessage";
import { getProduct, getSales } from "../../services/api";
import { Product, Sale } from "../../types";
import { formatCurrency } from "../../utils/formatters";
import { ArrowLeft, Edit, Package, ShoppingCart, TrendingUp, Calendar } from "lucide-react";

export default function ProductDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    setLoading(true);
    setError(null);

    Promise.all([getProduct(parseInt(id)), getSales()])
      .then(([productData, salesData]) => {
        setProduct(productData);
        setSales(salesData);
      })
      .catch((err) => {
        console.error(err);
        setError("Impossible de charger les détails du produit.");
      })
      .finally(() => setLoading(false));
  }, [id]);

  // Calculate metrics
  const productSales = sales.filter((sale) =>
    sale.items.some((item) => item.product_id === product?.id)
  );

  const totalQuantitySold = productSales.reduce((sum, sale) => {
    const item = sale.items.find((i) => i.product_id === product?.id);
    return sum + (item ? item.quantity : 0);
  }, 0);

  const totalRevenue = productSales.reduce((sum, sale) => {
    const item = sale.items.find((i) => i.product_id === product?.id);
    return sum + (item ? parseFloat(item.line_total) : 0);
  }, 0);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="p-4">
        <ErrorMessage message={error || "Produit non trouvé"} />
        <Button onClick={() => navigate("/products")} className="mt-4">
          <ArrowLeft className="mr-2 h-4 w-4" /> Retour aux produits
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate("/products")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <Header title={product.name} subtitle={`Référence: ${product.reference}`} />
        </div>
        <Button onClick={() => navigate(`/products/${product.id}/edit`)}>
          <Edit className="mr-2 h-4 w-4" /> Modifier
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Detail Card */}
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col md:flex-row gap-6">
          <div className="w-full md:w-48 h-48 rounded-lg bg-slate-100 flex items-center justify-center border border-slate-200 overflow-hidden self-center">
            {product.image_url ? (
              <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
            ) : (
              <Package className="h-16 w-16 text-slate-400" />
            )}
          </div>
          <div className="flex-1 flex flex-col justify-between">
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-medium text-slate-500">Nom du produit</h3>
                <p className="text-lg font-semibold text-slate-900">{product.name}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-medium text-slate-500">Référence</h3>
                  <p className="font-mono text-slate-900">{product.reference}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-slate-500">Prix de vente normal</h3>
                  <p className="text-lg font-bold text-slate-900">{formatCurrency(product.normal_price)}</p>
                </div>
              </div>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-500">
              Créé le : {new Date(product.created_at).toLocaleDateString("fr-FR")}
            </div>
          </div>
        </div>

        {/* Stats Column */}
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-medium text-slate-500">Chiffre d'affaires</h4>
                <p className="text-2xl font-bold text-slate-900">{formatCurrency(totalRevenue)}</p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-green-50 p-2.5 text-green-600">
                <ShoppingCart className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-medium text-slate-500">Unités vendues</h4>
                <p className="text-2xl font-bold text-slate-900">{totalQuantitySold} pcs</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sale History */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Historique des ventes de ce produit</h3>
        {productSales.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">Aucune vente enregistrée pour ce produit.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600 text-sm">
                  <th className="px-4 py-2 text-left">Facture</th>
                  <th className="px-4 py-2 text-left">Date</th>
                  <th className="px-4 py-2 text-center">Quantité</th>
                  <th className="px-4 py-2 text-right">Prix Unitaire</th>
                  <th className="px-4 py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {productSales.map((sale) => {
                  const item = sale.items.find((i) => i.product_id === product.id);
                  if (!item) return null;
                  return (
                    <tr key={sale.id} className="border-b border-slate-100 hover:bg-slate-50 text-sm">
                      <td className="px-4 py-3 font-semibold text-blue-600">
                        <Link to={`/sales/${sale.id}`}>{sale.invoice_number}</Link>
                      </td>
                      <td className="px-4 py-3 text-slate-500 flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        {new Date(sale.sale_date).toLocaleDateString("fr-FR")}
                      </td>
                      <td className="px-4 py-3 text-center text-slate-900 font-medium">{item.quantity}</td>
                      <td className="px-4 py-3 text-right text-slate-600">{formatCurrency(item.unit_price)}</td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900">
                        {formatCurrency(item.line_total)}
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
