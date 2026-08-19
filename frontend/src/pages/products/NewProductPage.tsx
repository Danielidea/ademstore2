import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "../../components/layout/Header";
import { ProductForm } from "../../components/products/ProductForm";
import { createProduct, ProductCreate, ProductUpdate } from "../../services/api";

export default function NewProductPage() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (data: ProductCreate | ProductUpdate) => {
    setIsLoading(true);
    setError(null);
    
    try {
      await createProduct(data as ProductCreate);
      navigate("/products");
    } catch (err: any) {
      if (err.message?.includes("409")) {
        setError("Cette référence existe déjà.");
      } else {
        setError("Impossible de créer le produit. Veuillez vérifier les informations saisies.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    navigate("/products");
  };

  return (
    <div>
      <Header
        title="Nouveau produit"
        subtitle="Ajoutez un produit à votre catalogue"
      />

      <div className="max-w-2xl">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          {error && (
            <div className="mb-4 rounded-lg bg-red-50 border border-red-200 p-4">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}
          <ProductForm
            onSubmit={handleSubmit}
            onCancel={handleCancel}
            isLoading={isLoading}
          />
        </div>
      </div>
    </div>
  );
}
