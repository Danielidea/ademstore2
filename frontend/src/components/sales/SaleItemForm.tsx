import { useState, useEffect, useRef } from "react";
import { Product } from "../../types";
import { Input } from "../ui/Input";
import { Button } from "../ui/Button";
import { QuantityInput, type QuantityInputRef } from "./QuantityInput";
import { X } from "lucide-react";

interface SaleItemFormProps {
  product: Product;
  onAddItem: (productId: number, quantity: number, unitPrice: number, displayQuantity?: string) => void;
  onCancel: () => void;
}

export function SaleItemForm({ product, onAddItem, onCancel }: SaleItemFormProps) {
  const [unitPrice, setUnitPrice] = useState(() => {
    const price = parseFloat(product.normal_price);
    return isNaN(price) ? 0 : price;
  });
  const [quantity, setQuantity] = useState(1);
  const quantityInputRef = useRef<QuantityInputRef>(null);

  const total = quantity * unitPrice;

  const handleAdd = () => {
    if (quantity > 0 && unitPrice >= 0) {
      const display = quantityInputRef.current?.getDisplayQuantity() || "";
      onAddItem(product.id, quantity, unitPrice, display);
    }
  };

  // Only reset when product actually changes (using product.id as key)
  useEffect(() => {
    const price = parseFloat(product.normal_price);
    setUnitPrice(isNaN(price) ? 0 : price);
    setQuantity(1);
  }, [product.id]);

  return (
    <div className="border border-slate-200 rounded-lg p-4 bg-slate-50">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="font-semibold text-slate-900">{product.name}</h3>
          <p className="text-sm text-slate-500">
            Référence : {product.reference}
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="text-slate-400 hover:text-slate-600"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Prix normal
          </label>
          <div className="text-slate-600">
            {parseFloat(product.normal_price).toLocaleString()} F
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Prix de vente
          </label>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min="0"
              step="0.01"
              value={unitPrice}
              onChange={(e) => setUnitPrice(parseFloat(e.target.value) || 0)}
              className="w-32"
            />
            <span className="text-sm text-slate-600">F</span>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Quantité
          </label>
          <QuantityInput ref={quantityInputRef} value={quantity} onChange={setQuantity} />
        </div>

        <div className="pt-4 border-t border-slate-200">
          <div className="text-sm text-slate-500 mb-2">
            {quantity} × {Math.round(unitPrice).toLocaleString()} F = {Math.round(total).toLocaleString()} F
          </div>
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-slate-700">Total</span>
            <span className="text-2xl font-bold text-slate-900">
              {Math.round(total).toLocaleString()} F
            </span>
          </div>
          <Button onClick={handleAdd} className="w-full" disabled={quantity <= 0 || unitPrice < 0}>
            Ajouter
          </Button>
        </div>
      </div>
    </div>
  );
}
