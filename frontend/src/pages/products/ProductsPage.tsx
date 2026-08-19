import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "../../components/layout/Header";
import { Button } from "../../components/ui/Button";
import { Spinner } from "../../components/ui/Spinner";
import { ErrorMessage } from "../../components/ui/ErrorMessage";
import { EmptyState } from "../../components/ui/EmptyState";
import { ProductTable } from "../../components/products/ProductTable";
import { ProductSearch } from "../../components/products/ProductSearch";
import { Modal } from "../../components/ui/Modal";
import { getProducts, deleteProduct } from "../../services/api";
import { Product } from "../../types";
import { Plus } from "lucide-react";

export default function ProductsPage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadProducts = () => {
    setLoading(true);
    setError(null);
    getProducts()
      .then(setProducts)
      .catch(() => setError("Impossible de charger les produits."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const filteredProducts = useMemo(() => {
    if (!searchQuery) return products;
    
    const query = searchQuery.toLowerCase();
    return products.filter(
      (product) =>
        product.name.toLowerCase().includes(query) ||
        product.reference.toLowerCase().includes(query)
    );
  }, [products, searchQuery]);

  const handleEdit = (product: Product) => {
    navigate(`/products/${product.id}/edit`);
  };

  const handleDeleteClick = (product: Product) => {
    setProductToDelete(product);
    setDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!productToDelete) return;
    
    setDeleting(true);
    try {
      await deleteProduct(productToDelete.id);
      setDeleteModalOpen(false);
      setProductToDelete(null);
      loadProducts();
    } catch (err) {
      setError("Impossible de supprimer le produit.");
    } finally {
      setDeleting(false);
    }
  };

  const handleClearSearch = () => {
    setSearchQuery("");
  };

  if (loading) {
    return (
      <div>
        <Header
          title="Produits"
          subtitle="Gérez votre catalogue de produits"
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
          title="Produits"
          subtitle="Gérez votre catalogue de produits"
        />
        <ErrorMessage message={error} onRetry={loadProducts} />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <Header
          title="Produits"
          subtitle="Gérez votre catalogue de produits"
        />
        <Button onClick={() => navigate("/products/new")}>
          <Plus className="mr-2 h-4 w-4" />
          Ajouter un produit
        </Button>
      </div>

      <div className="mb-6">
        <ProductSearch
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onClear={handleClearSearch}
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        {filteredProducts.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title={searchQuery ? "Aucun produit trouvé" : "Aucun produit"}
              description={
                searchQuery
                  ? "Aucun produit ne correspond à votre recherche"
                  : "Commencez par ajouter votre premier produit"
              }
              actionLabel="Ajouter un produit"
              onAction={() => navigate("/products/new")}
              showAction={!searchQuery}
            />
          </div>
        ) : (
          <ProductTable
            products={filteredProducts}
            onEdit={handleEdit}
            onDelete={handleDeleteClick}
          />
        )}
      </div>

      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Confirmer la suppression"
      >
        <p className="text-slate-600 mb-2">
          Êtes-vous sûr de vouloir supprimer le produit "{productToDelete?.name}" ?
        </p>
        <p className="text-sm text-slate-500 mb-6">
          Cette action ne supprimera pas les anciennes ventes.
        </p>
        <div className="flex gap-3 justify-end">
          <Button
            variant="ghost"
            onClick={() => setDeleteModalOpen(false)}
            disabled={deleting}
          >
            Annuler
          </Button>
          <Button
            variant="danger"
            onClick={handleDeleteConfirm}
            isLoading={deleting}
          >
            Supprimer
          </Button>
        </div>
      </Modal>
    </div>
  );
}
