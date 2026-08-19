import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "../../components/layout/Header";
import { ClientForm } from "../../components/clients/ClientForm";
import { createClient, ClientCreate, ClientUpdate } from "../../services/api";

export default function NewClientPage() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (data: ClientCreate | ClientUpdate) => {
    setIsLoading(true);
    setError(null);
    
    try {
      await createClient(data as ClientCreate);
      navigate("/clients");
    } catch (err: any) {
      setError("Impossible de créer le client. Veuillez vérifier les informations saisies.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    navigate("/clients");
  };

  return (
    <div>
      <Header
        title="Nouveau client"
        subtitle="Ajoutez un client à votre base"
      />

      <div className="max-w-2xl">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          {error && (
            <div className="mb-4 rounded-lg bg-red-50 border border-red-200 p-4">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}
          <ClientForm
            onSubmit={handleSubmit}
            onCancel={handleCancel}
            isLoading={isLoading}
          />
        </div>
      </div>
    </div>
  );
}
