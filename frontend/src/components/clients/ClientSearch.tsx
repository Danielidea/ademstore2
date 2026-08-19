import { Input } from "../ui/Input";
import { Search } from "lucide-react";

interface ClientSearchProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onClear: () => void;
}

export function ClientSearch({ searchQuery, onSearchChange, onClear }: ClientSearchProps) {
  return (
    <div className="relative">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
      <Input
        placeholder="Rechercher un client (nom, téléphone)..."
        value={searchQuery}
        onChange={(e) => onSearchChange(e.target.value)}
        className="pl-10"
      />
      {searchQuery && (
        <button
          type="button"
          onClick={onClear}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-500 hover:text-slate-700"
        >
          Effacer
        </button>
      )}
    </div>
  );
}
