import { useState } from "react";
import { Modal } from "../ui/Modal";
import { ProductForm } from "./ProductForm";
import { ProductCreate, ProductUpdate, createProduct } from "../../services/api";
import { Product } from "../../types";

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (product: Product) => void;
}

export function ProductFormModal({ isOpen, onClose, onCreated }: ProductFormModalProps) {
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (data: ProductCreate | ProductUpdate) => {
    setIsLoading(true);
    try {
      const newProduct = await createProduct(data as ProductCreate);
      onCreated(newProduct);
      onClose();
    } catch (error) {
      console.error("Failed to create product:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Nouveau produit">
      <ProductForm
        onSubmit={handleSubmit}
        onCancel={onClose}
        isLoading={isLoading}
      />
    </Modal>
  );
}
