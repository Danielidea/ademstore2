import { Product } from "../../types";
import { Button } from "../ui/Button";
import { formatCurrency } from "../../utils/formatters";
import { Link } from "react-router-dom";

interface ProductTableProps {
  products: Product[];
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
}

export function ProductTable({ products, onEdit, onDelete }: ProductTableProps) {
  if (products.length === 0) {
    return (
      <div className="text-center py-8 text-slate-600">
        Aucun produit pour le moment.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-slate-200">
            <th className="px-4 py-3 text-left text-sm font-medium text-slate-600">Image</th>
            <th className="px-4 py-3 text-left text-sm font-medium text-slate-600">Produit</th>
            <th className="px-4 py-3 text-left text-sm font-medium text-slate-600">Référence</th>
            <th className="px-4 py-3 text-left text-sm font-medium text-slate-600">Prix</th>
            <th className="px-4 py-3 text-right text-sm font-medium text-slate-600">Actions</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.id} className="border-b border-slate-100 hover:bg-slate-50">
              <td className="px-4 py-3">
                {product.image_url ? (
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="w-10 h-10 rounded object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <div className="w-10 h-10 rounded bg-slate-200 flex items-center justify-center text-slate-400 text-xs">
                    📦
                  </div>
                )}
              </td>
              <td className="px-4 py-3 text-sm font-medium text-slate-900">
                <Link to={`/products/${product.id}`} className="text-blue-600 hover:text-blue-800 hover:underline">
                  {product.name}
                </Link>
              </td>
              <td className="px-4 py-3 text-sm text-slate-600">{product.reference}</td>
              <td className="px-4 py-3 text-sm text-slate-600">{formatCurrency(product.normal_price)}</td>
              <td className="px-4 py-3 text-right">
                <div className="flex justify-end gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onEdit(product)}
                  >
                    Modifier
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => onDelete(product)}
                  >
                    Supprimer
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
