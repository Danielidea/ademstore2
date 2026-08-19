import { formatCurrency } from "../../utils/formatters";

interface SaleSummaryProps {
  total: number;
  itemCount: number;
}

export function SaleSummary({ total, itemCount }: SaleSummaryProps) {
  return (
    <div className="border-t border-slate-200 pt-4 mt-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm text-slate-600">
          {itemCount} {itemCount === 1 ? "article" : "articles"}
        </span>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-lg font-semibold text-slate-900">TOTAL</span>
        <span className="text-2xl font-bold text-slate-900">
          {formatCurrency(total)}
        </span>
      </div>
    </div>
  );
}
