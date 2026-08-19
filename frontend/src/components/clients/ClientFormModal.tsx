import { useState } from "react";
import { Modal } from "../ui/Modal";
import { ClientForm } from "./ClientForm";
import { ClientCreate, ClientUpdate, createClient } from "../../services/api";
import { Client } from "../../types";

interface ClientFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (client: Client) => void;
}

export function ClientFormModal({ isOpen, onClose, onCreated }: ClientFormModalProps) {
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (data: ClientCreate | ClientUpdate) => {
    setIsLoading(true);
    try {
      const newClient = await createClient(data as ClientCreate);
      onCreated(newClient);
      onClose();
    } catch (error) {
      console.error("Failed to create client:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Nouveau client">
      <ClientForm
        onSubmit={handleSubmit}
        onCancel={onClose}
        isLoading={isLoading}
      />
    </Modal>
  );
}
