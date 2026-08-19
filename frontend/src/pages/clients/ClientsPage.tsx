import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "../../components/layout/Header";
import { Button } from "../../components/ui/Button";
import { Spinner } from "../../components/ui/Spinner";
import { ErrorMessage } from "../../components/ui/ErrorMessage";
import { EmptyState } from "../../components/ui/EmptyState";
import { ClientTable } from "../../components/clients/ClientTable";
import { ClientSearch } from "../../components/clients/ClientSearch";
import { Modal } from "../../components/ui/Modal";
import { getClients, deleteClient } from "../../services/api";
import { Client } from "../../types";
import { Plus } from "lucide-react";

export default function ClientsPage() {
  const navigate = useNavigate();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [clientToDelete, setClientToDelete] = useState<Client | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadClients = () => {
    setLoading(true);
    setError(null);
    getClients()
      .then(setClients)
      .catch(() => setError("Impossible de charger les clients."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadClients();
  }, []);

  const filteredClients = useMemo(() => {
    if (!searchQuery) return clients;
    
    const query = searchQuery.toLowerCase();
    return clients.filter(
      (client) =>
        client.name.toLowerCase().includes(query) ||
        (client.phone && client.phone.toLowerCase().includes(query))
    );
  }, [clients, searchQuery]);

  const handleEdit = (client: Client) => {
    navigate(`/clients/${client.id}/edit`);
  };

  const handleDeleteClick = (client: Client) => {
    setClientToDelete(client);
    setDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!clientToDelete) return;
    
    setDeleting(true);
    try {
      await deleteClient(clientToDelete.id);
      setDeleteModalOpen(false);
      setClientToDelete(null);
      loadClients();
    } catch (err) {
      setError("Impossible de supprimer le client.");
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
          title="Clients"
          subtitle="Gérez votre base de clients"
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
          title="Clients"
          subtitle="Gérez votre base de clients"
        />
        <ErrorMessage message={error} onRetry={loadClients} />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <Header
          title="Clients"
          subtitle="Gérez votre base de clients"
        />
        <Button onClick={() => navigate("/clients/new")}>
          <Plus className="mr-2 h-4 w-4" />
          Ajouter un client
        </Button>
      </div>

      <div className="mb-6">
        <ClientSearch
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onClear={handleClearSearch}
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        {filteredClients.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title={searchQuery ? "Aucun client trouvé" : "Aucun client"}
              description={
                searchQuery
                  ? "Aucun client ne correspond à votre recherche"
                  : "Commencez par ajouter votre premier client"
              }
              actionLabel="Ajouter un client"
              onAction={() => navigate("/clients/new")}
              showAction={!searchQuery}
            />
          </div>
        ) : (
          <ClientTable
            clients={filteredClients}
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
          Êtes-vous sûr de vouloir supprimer le client "{clientToDelete?.name}" ?
        </p>
        <p className="text-sm text-slate-500 mb-6">
          Cette action ne supprimera pas ses anciennes ventes.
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
