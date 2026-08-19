import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Header } from "../../components/layout/Header";
import { ProductForm } from "../../components/products/ProductForm";
import { Spinner } from "../../components/ui/Spinner";
import { ErrorMessage } from "../../components/ui/ErrorMessage";
import { getProduct, updateProduct, ProductUpdate } from "../../services/api";
import type { Product } from "../../types";

export default function EditProductPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<ProductUpdate | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    
    setIsLoading(true);
    setError(null);
    
    getProduct(parseInt(id))
      .then((data: Product) => {
        // Convert normal_price from string to number for the form
        setProduct({
          name: data.name,
          reference: data.reference,
          normal_price: parseFloat(data.normal_price),
          image_url: data.image_url || undefined,
        });
      })
      .catch(() => setError("Impossible de charger le produit."))
      .finally(() => setIsLoading(false));
  }, [id]);

  const handleSubmit = async (data: ProductUpdate) => {
    if (!id) return;
    
    setIsSaving(true);
    setError(null);
    
    try {
      await updateProduct(parseInt(id), data);
      navigate("/products");
    } catch (err: any) {
      if (err.message?.includes("409")) {
        setError("Cette référence existe déjà.");
      } else {
        setError("Impossible de mettre à jour le produit. Veuillez vérifier les informations saisies.");
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    navigate("/products");
  };

  if (isLoading) {
    return (
      <div>
        <Header
          title="Modifier le produit"
          subtitle="Mettez à jour les informations du produit"
        />
        <div className="flex justify-center py-12">
          <Spinner size="lg" />
        </div>
      </div>
    );
  }

  if (error && !product) {
    return (
      <div>
        <Header
          title="Modifier le produit"
          subtitle="Mettez à jour les informations du produit"
        />
        <ErrorMessage message={error} onRetry={() => window.location.reload()} />
      </div>
    );
  }

  return (
    <div>
      <Header
        title="Modifier le produit"
        subtitle="Mettez à jour les informations du produit"
      />

      <div className="max-w-2xl">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          {error && (
            <div className="mb-4 rounded-lg bg-red-50 border border-red-200 p-4">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}
          {product && (
            <ProductForm
              initialData={product}
              onSubmit={handleSubmit}
              onCancel={handleCancel}
              isLoading={isSaving}
            />
          )}
        </div>
      </div>
    </div>
  );
}
