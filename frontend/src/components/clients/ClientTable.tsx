import { Client } from "../../types";
import { Button } from "../ui/Button";
import { Link } from "react-router-dom";

interface ClientTableProps {
  clients: Client[];
  onEdit: (client: Client) => void;
  onDelete: (client: Client) => void;
}

export function ClientTable({ clients, onEdit, onDelete }: ClientTableProps) {
  if (clients.length === 0) {
    return (
      <div className="text-center py-8 text-slate-600">
        Aucun client pour le moment.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-slate-200">
            <th className="px-4 py-3 text-left text-sm font-medium text-slate-600">Nom</th>
            <th className="px-4 py-3 text-left text-sm font-medium text-slate-600">Téléphone</th>
            <th className="px-4 py-3 text-right text-sm font-medium text-slate-600">Actions</th>
          </tr>
        </thead>
        <tbody>
          {clients.map((client) => (
            <tr key={client.id} className="border-b border-slate-100 hover:bg-slate-50">
              <td className="px-4 py-3 text-sm font-medium">
                <Link to={`/clients/${client.id}`} className="text-blue-600 hover:text-blue-800 hover:underline">
                  {client.name}
                </Link>
              </td>
              <td className="px-4 py-3 text-sm text-slate-600">{client.phone || "-"}</td>
              <td className="px-4 py-3 text-right">
                <div className="flex justify-end gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onEdit(client)}
                  >
                    Modifier
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => onDelete(client)}
                  >
                    Supprimer
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
