import { useEffect, useState, type FormEvent } from "react";
import { Header } from "../components/layout/Header";
import { Button } from "../components/ui/Button";
import { ErrorMessage } from "../components/ui/ErrorMessage";
import { Input } from "../components/ui/Input";
import { Spinner } from "../components/ui/Spinner";
import { getShopSettings, updateShopSettings } from "../services/api";

type SettingsForm = {
  shop_name: string;
  phone: string;
  address: string;
  email: string;
};

const emptyForm: SettingsForm = {
  shop_name: "Ma Boutique",
  phone: "",
  address: "",
  email: "",
};

export default function SettingsPage() {
  const [form, setForm] = useState<SettingsForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError(null);
    getShopSettings()
      .then((settings) => {
        setForm({
          shop_name: settings.shop_name,
          phone: settings.phone || "",
          address: settings.address || "",
          email: settings.email || "",
        });
      })
      .catch(() => setError("Impossible de charger les parametres."))
      .finally(() => setLoading(false));
  }, []);

  const updateField = (field: keyof SettingsForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setSaved(false);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);

    try {
      const settings = await updateShopSettings({
        shop_name: form.shop_name.trim() || "Ma Boutique",
        phone: form.phone.trim() || null,
        address: form.address.trim() || null,
        email: form.email.trim() || null,
      });

      setForm({
        shop_name: settings.shop_name,
        phone: settings.phone || "",
        address: settings.address || "",
        email: settings.email || "",
      });
      setSaved(true);
    } catch {
      setError("Impossible d'enregistrer les parametres.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <Header
        title="Parametres"
        subtitle="Configurez les informations affichees sur vos factures."
      />

      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner size="lg" />
        </div>
      ) : error ? (
        <ErrorMessage message={error} onRetry={() => window.location.reload()} />
      ) : (
        <form onSubmit={handleSubmit} className="max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="space-y-5">
            <Input
              label="Nom de la boutique"
              value={form.shop_name}
              onChange={(event) => updateField("shop_name", event.target.value)}
              maxLength={255}
              required
            />

            <Input
              label="Telephone"
              value={form.phone}
              onChange={(event) => updateField("phone", event.target.value)}
              maxLength={50}
            />

            <Input
              label="Email"
              type="email"
              value={form.email}
              onChange={(event) => updateField("email", event.target.value)}
              maxLength={255}
            />

            <div className="flex flex-col">
              <label htmlFor="shop-address" className="mb-1 text-sm font-medium text-slate-700">
                Adresse
              </label>
              <textarea
                id="shop-address"
                value={form.address}
                onChange={(event) => updateField("address", event.target.value)}
                maxLength={500}
                rows={4}
                className="rounded-md border border-slate-300 px-3 py-2 text-sm transition-colors focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-500/20"
              />
            </div>

            {saved && (
              <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                Parametres enregistres.
              </div>
            )}

            <div className="flex justify-end">
              <Button type="submit" isLoading={saving}>
                Enregistrer
              </Button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
