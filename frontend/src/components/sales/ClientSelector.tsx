import { useState, useMemo } from "react";
import { Client } from "../../types";

interface ClientSelectorProps {
  clients: Client[];
  selectedClientId: number | null;
  onSelectClient: (clientId: number | null) => void;
}

export function ClientSelector({ clients, selectedClientId, onSelectClient }: ClientSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  const selectedClient = useMemo(() => {
    if (selectedClientId === null) return null;
    return clients.find((c) => c.id === selectedClientId) || null;
  }, [clients, selectedClientId]);

  const handleSelect = (clientId: number | null) => {
    onSelectClient(clientId);
    setIsOpen(false);
  };

  return (
    <div className="relative">
      <label className="block text-sm font-medium text-slate-700 mb-2">
        Client
      </label>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-4 py-2 text-left bg-white border border-slate-300 rounded-lg hover:border-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
      >
        <div className="flex items-center justify-between">
          <span className={selectedClient ? "text-slate-900" : "text-slate-500"}>
            {selectedClient ? selectedClient.name : "Aucun client"}
          </span>
          <svg
            className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </div>
      </button>

      {isOpen && (
        <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-64 overflow-y-auto">
          <div className="py-1">
            <button
              type="button"
              onClick={() => handleSelect(null)}
              className={`w-full px-4 py-3 text-left hover:bg-slate-50 transition-colors ${
                selectedClientId === null ? "bg-blue-50 text-blue-700" : "text-slate-700"
              }`}
            >
              Aucun client
            </button>
            {clients.map((client) => (
              <button
                key={client.id}
                type="button"
                onClick={() => handleSelect(client.id)}
                className={`w-full px-4 py-3 text-left hover:bg-slate-50 transition-colors ${
                  selectedClientId === client.id ? "bg-blue-50 text-blue-700" : "text-slate-700"
                }`}
              >
                <div className="font-medium">{client.name}</div>
                {client.phone && (
                  <div className="text-sm text-slate-500">{client.phone}</div>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
