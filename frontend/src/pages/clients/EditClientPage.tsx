import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Header } from "../../components/layout/Header";
import { ClientForm } from "../../components/clients/ClientForm";
import { Spinner } from "../../components/ui/Spinner";
import { ErrorMessage } from "../../components/ui/ErrorMessage";
import { getClient, updateClient, ClientUpdate } from "../../services/api";
import type { Client } from "../../types";

export default function EditClientPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [client, setClient] = useState<ClientUpdate | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    
    setIsLoading(true);
    setError(null);
    
    getClient(parseInt(id))
      .then((data: Client) => {
        setClient({
          name: data.name,
          phone: data.phone || undefined,
        });
      })
      .catch(() => setError("Impossible de charger le client."))
      .finally(() => setIsLoading(false));
  }, [id]);

  const handleSubmit = async (data: ClientUpdate) => {
    if (!id) return;
    
    setIsSaving(true);
    setError(null);
    
    try {
      await updateClient(parseInt(id), data);
      navigate("/clients");
    } catch (err) {
      setError("Impossible de mettre à jour le client. Veuillez vérifier les informations saisies.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    navigate("/clients");
  };

  if (isLoading) {
    return (
      <div>
        <Header
          title="Modifier le client"
          subtitle="Mettez à jour les informations du client"
        />
        <div className="flex justify-center py-12">
          <Spinner size="lg" />
        </div>
      </div>
    );
  }

  if (error && !client) {
    return (
      <div>
        <Header
          title="Modifier le client"
          subtitle="Mettez à jour les informations du client"
        />
        <ErrorMessage message={error} onRetry={() => window.location.reload()} />
      </div>
    );
  }

  return (
    <div>
      <Header
        title="Modifier le client"
        subtitle="Mettez à jour les informations du client"
      />

      <div className="max-w-2xl">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          {error && (
            <div className="mb-4 rounded-lg bg-red-50 border border-red-200 p-4">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}
          {client && (
            <ClientForm
              initialData={client}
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
