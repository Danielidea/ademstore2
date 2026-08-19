import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "../../components/layout/Header";
import { Button } from "../../components/ui/Button";
import { Spinner } from "../../components/ui/Spinner";
import { ErrorMessage } from "../../components/ui/ErrorMessage";
import { EmptyState } from "../../components/ui/EmptyState";
import { getSales, exportSalesExcel, exportSalesCSV, exportSalesDetailedExcel, exportSalesDetailedCSV } from "../../services/api";
import { Sale } from "../../types";
import { formatCurrency } from "../../utils/formatters";
import { Plus, Download, FileSpreadsheet, FileText } from "lucide-react";

export default function SalesPage() {
  const navigate = useNavigate();
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [exporting, setExporting] = useState(false);

  const loadSales = () => {
    setLoading(true);
    setError(null);
    getSales()
      .then(setSales)
      .catch(() => setError("Impossible de charger les ventes."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSales();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (showExportMenu && !(event.target as HTMLElement).closest('.export-menu')) {
        setShowExportMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showExportMenu]);

  const handleViewSale = (saleId: number) => {
    navigate(`/sales/${saleId}`);
  };

  const handleExport = async (exportFn: () => Promise<void>) => {
    setExporting(true);
    try {
      await exportFn();
    } catch (err) {
      console.error("Export failed:", err);
    } finally {
      setExporting(false);
      setShowExportMenu(false);
    }
  };

  if (loading) {
    return (
      <div>
        <Header
          title="Ventes"
          subtitle="Gérez vos ventes et factures"
        />
        <div className="flex justify-center py-12">
          <Spinner size="lg" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <Header
          title="Ventes"
          subtitle="Gérez vos ventes et factures"
        />
        <ErrorMessage message={error} onRetry={loadSales} />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <Header
          title="Ventes"
          subtitle="Gérez vos ventes et factures"
        />
        <div className="flex gap-3">
          <div className="relative">
            <Button
              variant="secondary"
              onClick={() => setShowExportMenu(!showExportMenu)}
              disabled={exporting}
            >
              <Download className="mr-2 h-4 w-4" />
              {exporting ? "Export..." : "Exporter"}
            </Button>
            
            {showExportMenu && (
              <div className="export-menu absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-slate-200 z-10">
                <div className="p-2">
                  <div className="text-xs font-semibold text-slate-500 mb-2 px-2">VENTES</div>
                  <button
                    onClick={() => handleExport(() => exportSalesExcel())}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-slate-100 rounded flex items-center gap-2"
                    disabled={exporting}
                  >
                    <FileSpreadsheet className="h-4 w-4" />
                    Excel (.xlsx)
                  </button>
                  <button
                    onClick={() => handleExport(() => exportSalesCSV())}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-slate-100 rounded flex items-center gap-2"
                    disabled={exporting}
                  >
                    <FileText className="h-4 w-4" />
                    CSV (.csv)
                  </button>
                  
                  <div className="text-xs font-semibold text-slate-500 mb-2 mt-3 px-2">VENTES DÉTAILLÉES</div>
                  <button
                    onClick={() => handleExport(() => exportSalesDetailedExcel())}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-slate-100 rounded flex items-center gap-2"
                    disabled={exporting}
                  >
                    <FileSpreadsheet className="h-4 w-4" />
                    Excel (.xlsx)
                  </button>
                  <button
                    onClick={() => handleExport(() => exportSalesDetailedCSV())}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-slate-100 rounded flex items-center gap-2"
                    disabled={exporting}
                  >
                    <FileText className="h-4 w-4" />
                    CSV (.csv)
                  </button>
                </div>
              </div>
            )}
          </div>
          
          <Button onClick={() => navigate("/sales/new")}>
            <Plus className="mr-2 h-4 w-4" />
            Nouvelle vente
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        {sales.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="Aucune vente"
              description="Commencez par créer votre première vente"
              actionLabel="Nouvelle vente"
              onAction={() => navigate("/sales/new")}
            />
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {sales.map((sale) => (
              <div
                key={sale.id}
                className="p-6 hover:bg-slate-50 cursor-pointer transition-colors"
                onClick={() => handleViewSale(sale.id)}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-slate-900">
                      {sale.invoice_number}
                    </div>
                    <div className="text-sm text-slate-500 mt-1">
                      {new Date(sale.created_at).toLocaleDateString('fr-FR')}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-slate-900">
                      {formatCurrency(sale.total_amount)}
                    </div>
                    <div className="text-sm text-slate-500 mt-1">
                      {sale.items.length} article{sale.items.length > 1 ? 's' : ''}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
