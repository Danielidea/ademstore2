import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { Product } from "../../types";
import { Input } from "../ui/Input";
import { Spinner } from "../ui/Spinner";

interface ProductSearchProps {
  products: Product[];
  loading: boolean;
  onSelectProduct: (product: Product) => void;
  placeholder?: string;
}

export function ProductSearch({
  products,
  loading,
  onSelectProduct,
  placeholder = "Rechercher un produit...",
}: ProductSearchProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  const filteredProducts = useMemo(() => {
    if (!searchQuery) return products.slice(0, 8);

    const query = searchQuery.toLowerCase();
    return products.filter(
      (product) =>
        product.name.toLowerCase().includes(query) ||
        product.reference.toLowerCase().includes(query),
    );
  }, [products, searchQuery]);

  const handleSelect = (product: Product) => {
    onSelectProduct(product);
    setSearchQuery("");
    setIsSearching(false);
  };

  return (
    <div className="relative">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input
          placeholder={placeholder}
          value={searchQuery}
          onChange={(event) => {
            setSearchQuery(event.target.value);
            setIsSearching(true);
          }}
          onFocus={() => setIsSearching(true)}
          className="pl-10 pr-10"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            aria-label="Effacer la recherche"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {isSearching && (
        <div className="absolute z-10 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Spinner size="sm" />
            </div>
          ) : products.length === 0 ? (
            <div className="p-4 text-center text-sm text-slate-500">
              Aucun produit disponible
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="p-4 text-center text-sm text-slate-500">
              Aucun produit trouve
            </div>
          ) : (
            <div className="py-1">
              {filteredProducts.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => handleSelect(product)}
                  className="w-full px-4 py-3 text-left transition-colors hover:bg-slate-50"
                >
                  <div className="font-medium text-slate-900">{product.name}</div>
                  <div className="text-sm text-slate-500">
                    {product.reference} - {parseFloat(product.normal_price).toLocaleString()} F
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
