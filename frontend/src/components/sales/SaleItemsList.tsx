import { Button } from "../ui/Button";
import { Pencil, Trash2 } from "lucide-react";

interface SaleItem {
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  total: number;
  displayQuantity?: string; // Optional display format like "5 × 12 pcs"
}

interface SaleItemsListProps {
  items: SaleItem[];
  onUpdateQuantity: (productId: number, quantity: number) => void;
  onEditItem: (productId: number) => void;
  onDeleteItem: (productId: number) => void;
  onClearCart?: () => void;
}

export function SaleItemsList({
  items,
  onUpdateQuantity,
  onEditItem,
  onDeleteItem,
  onClearCart,
}: SaleItemsListProps) {
  if (items.length === 0) {
    return (
      <div className="text-center py-8 text-slate-500">
        Aucun article ajouté
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div
          key={item.productId}
          className="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-lg shadow-sm hover:border-slate-300 transition-colors"
        >
          <div className="flex-1 mr-4">
            <div className="font-semibold text-slate-900">{item.productName}</div>
            <div className="text-sm text-slate-500 mt-0.5">
              {item.unitPrice.toLocaleString()} F / pcs
            </div>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-xs text-slate-500 font-medium">Quantité :</span>
              <input
                type="number"
                min="1"
                value={item.quantity}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!isNaN(val) && val > 0) {
                    onUpdateQuantity(item.productId, val);
                  }
                }}
                className="w-20 rounded-md border border-slate-300 px-2 py-1 text-center text-sm font-medium focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-500/20"
              />
            </div>
          </div>
          <div className="text-right flex flex-col items-end justify-between self-stretch">
            <div className="font-bold text-slate-900 text-lg">
              {item.total.toLocaleString()} F
            </div>
            <div className="flex gap-1 mt-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onEditItem(item.productId)}
                title="Modifier dans le formulaire"
              >
                <Pencil className="h-4 w-4 text-slate-500" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onDeleteItem(item.productId)}
                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                title="Supprimer"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      ))}

      {onClearCart && (
        <div className="flex justify-end pt-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (window.confirm("Voulez-vous vraiment vider le panier ?")) {
                onClearCart();
              }
            }}
            className="text-red-600 hover:text-red-700 hover:bg-red-50 flex items-center gap-1.5"
          >
            <Trash2 className="h-4 w-4" />
            Vider le panier
          </Button>
        </div>
      )}
    </div>
  );
}
