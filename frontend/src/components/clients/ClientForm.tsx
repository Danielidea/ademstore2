import { useState } from "react";
import { Input } from "../ui/Input";
import { Button } from "../ui/Button";
import { ClientCreate, ClientUpdate } from "../../services/api";

interface ClientFormProps {
  initialData?: ClientUpdate;
  onSubmit: (data: ClientCreate | ClientUpdate) => void;
  onCancel: () => void;
  isLoading: boolean;
}

export function ClientForm({ initialData, onSubmit, onCancel, isLoading }: ClientFormProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = (data: ClientCreate | ClientUpdate): boolean => {
    const newErrors: Record<string, string> = {};

    if (!data.name || data.name.trim() === "") {
      newErrors.name = "Le nom du client est obligatoire.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const data: ClientCreate | ClientUpdate = {
      name: formData.get("name") as string,
      phone: formData.get("phone") as string || undefined,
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
          placeholder="Ex: Jean Dupont"
          required
        />
        {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
      </div>
      <div>
        <Input
          label="Téléphone"
          name="phone"
          type="tel"
          defaultValue={initialData?.phone || ""}
          placeholder="Ex: 690123456"
        />
      </div>
      <div className="flex gap-3 pt-4">
        <Button type="submit" isLoading={isLoading}>
          {initialData ? "Mettre à jour" : "Ajouter le client"}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Annuler
        </Button>
      </div>
    </form>
  );
}
