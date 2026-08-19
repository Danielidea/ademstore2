import { useState } from "react";
import { Input } from "../ui/Input";
import { Button } from "../ui/Button";
import { ProductCreate, ProductUpdate, uploadProductImage } from "../../services/api";

interface ProductFormProps {
  initialData?: ProductUpdate;
  onSubmit: (data: ProductCreate | ProductUpdate) => void;
  onCancel: () => void;
  isLoading: boolean;
}

export function ProductForm({ initialData, onSubmit, onCancel, isLoading }: ProductFormProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(initialData?.image_url || null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const validate = (data: ProductCreate | ProductUpdate): boolean => {
    const newErrors: Record<string, string> = {};

    if (!data.name || data.name.trim() === "") {
      newErrors.name = "Le nom du produit est obligatoire.";
    }

    if (!data.reference || data.reference.trim() === "") {
      newErrors.reference = "La référence est obligatoire.";
    }

    if (data.normal_price !== undefined && data.normal_price < 0) {
      newErrors.normal_price = "Le prix doit être supérieur ou égal à 0.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setUploadError(null);
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    let imageUrl = formData.get("image_url") as string || undefined;
    
    // Upload image if file is selected
    if (imageFile) {
      setIsUploading(true);
      setUploadError(null);
      try {
        const uploadResult = await uploadProductImage(imageFile);
        imageUrl = uploadResult.url;
      } catch (err: any) {
        setUploadError("Échec du téléchargement de l'image.");
        setIsUploading(false);
        return;
      } finally {
        setIsUploading(false);
      }
    }
    
    const data: ProductCreate | ProductUpdate = {
      name: formData.get("name") as string,
      reference: formData.get("reference") as string,
      normal_price: parseFloat(formData.get("normal_price") as string),
      image_url: imageUrl,
    };

    if (validate(data)) {
      onSubmit(data);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Input
          label="Nom"
          name="name"
          defaultValue={initialData?.name}
          placeholder="Ex: Coca-Cola"
          required
        />
        {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
      </div>
      <div>
        <Input
          label="Référence"
          name="reference"
          defaultValue={initialData?.reference}
          placeholder="Ex: COCA33"
          required
        />
        {errors.reference && <p className="mt-1 text-sm text-red-600">{errors.reference}</p>}
      </div>
      <div>
        <Input
          label="Prix"
          name="normal_price"
          type="number"
          step="0.01"
          min="0"
          defaultValue={initialData?.normal_price}
          placeholder="Ex: 500"
          required
        />
        {errors.normal_price && <p className="mt-1 text-sm text-red-600">{errors.normal_price}</p>}
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Image</label>
        <div className="space-y-3">
          <div>
            <input
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp"
              onChange={handleFileChange}
              className="block w-full text-sm text-slate-500
                file:mr-4 file:py-2 file:px-4
                file:rounded-md file:border-0
                file:text-sm file:font-semibold
                file:bg-blue-50 file:text-blue-700
                hover:file:bg-blue-100"
            />
          </div>
          {imagePreview && (
            <div className="relative w-32 h-32">
              <img
                src={imagePreview}
                alt="Preview"
                className="w-full h-full object-cover rounded-md border border-slate-200"
              />
              <button
                type="button"
                onClick={() => {
                  setImageFile(null);
                  setImagePreview(null);
                }}
                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
              >
                ×
              </button>
            </div>
          )}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-300"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white text-slate-500">ou</span>
            </div>
          </div>
          <Input
            label="Image (URL)"
            name="image_url"
            type="url"
            defaultValue={initialData?.image_url || ""}
            placeholder="https://exemple.com/image.jpg"
          />
          {uploadError && <p className="mt-1 text-sm text-red-600">{uploadError}</p>}
        </div>
      </div>
      <div className="flex gap-3 pt-4">
        <Button type="submit" isLoading={isLoading || isUploading}>
          {isUploading ? "Téléchargement..." : initialData ? "Mettre à jour" : "Ajouter le produit"}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Annuler
        </Button>
      </div>
    </form>
  );
}
