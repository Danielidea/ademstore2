import { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "../../components/layout/Header";
import { Button } from "../../components/ui/Button";
import { Spinner } from "../../components/ui/Spinner";
import { ErrorMessage } from "../../components/ui/ErrorMessage";
import { ClientSelector } from "../../components/sales/ClientSelector";
import { ProductSearch } from "../../components/sales/ProductSearch";
import { SaleItemsList } from "../../components/sales/SaleItemsList";
import { SaleSummary } from "../../components/sales/SaleSummary";
import { QuantityInput, type QuantityInputRef } from "../../components/sales/QuantityInput";
import { getProducts, getClients, createSale, type SaleCreate } from "../../services/api";
import { Product, Client } from "../../types";
import { formatCurrency } from "../../utils/formatters";
import { Package, Plus, ShoppingCart, User } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { ProductFormModal } from "../../components/products/ProductFormModal";
import { ClientFormModal } from "../../components/clients/ClientFormModal";

interface SaleItem {
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  total: number;
  displayQuantity?: string;
}

const getProductPrice = (product: Product | null) => {
  if (!product) return 0;
  const price = parseFloat(product.normal_price);
  return Number.isNaN(price) ? 0 : price;
};

export default function NewSalePage() {
  const navigate = useNavigate();
  const quantityInputRef = useRef<QuantityInputRef>(null);
  const { cart, setClient, addItem, updateItem, removeItem, clearCart, isModified } = useCart();
  const [showProductModal, setShowProductModal] = useState(false);
  const [showClientModal, setShowClientModal] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [unitPrice, setUnitPrice] = useState(0);
  const [creating, setCreating] = useState(false);

  // Initialize client from cart
  const [selectedClientId, setSelectedClientId] = useState<number | null>(cart.clientId);
  
  useEffect(() => {
    setSelectedClientId(cart.clientId);
  }, [cart.clientId]);

  // Keyboard shortcut for creating sale (Ctrl+Enter)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === 'Enter') {
        e.preventDefault();
        handleCreateSale();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart.items, selectedClientId, creating]);

  useEffect(() => {
    setLoading(true);
    setError(null);

    Promise.all([getProducts(), getClients()])
      .then(([productData, clientData]) => {
        setProducts(productData);
        setClients(clientData);
      })
      .catch(() => setError("Impossible de charger les donnees de vente."))
      .finally(() => setLoading(false));
  }, []);

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    setQuantity(1);
    setUnitPrice(getProductPrice(product));
    setError(null);
  };

  const handleProductCreated = (product: Product) => {
    setProducts(prev => [product, ...prev]);
    handleSelectProduct(product);
  };

  const handleClientCreated = (client: Client) => {
    setClients(prev => [client, ...prev]);
    handleSelectClient(client.id);
  };

  const handleSelectClient = (clientId: number | null) => {
    setSelectedClientId(clientId);
    setClient(clientId);
  };

  const handleAddItem = () => {
    if (!selectedProduct) {
      setError("Selectionnez un produit a ajouter.");
      return;
    }

    if (quantity <= 0) {
      setError("La quantite doit etre superieure a 0.");
      return;
    }

    if (unitPrice < 0) {
      setError("Le prix de vente doit etre positif.");
      return;
    }

    const displayQuantity = quantityInputRef.current?.getDisplayQuantity() || `${quantity} pcs`;
    const newItem: SaleItem = {
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      quantity,
      unitPrice,
      total: quantity * unitPrice,
      displayQuantity,
    };

    addItem(newItem);

    setSelectedProduct(null);
    setQuantity(1);
    setUnitPrice(0);
    setError(null);
  };

  const handleEditItem = (productId: number) => {
    const product = products.find((item) => item.id === productId);
    const item = cart.items.find((saleItem) => saleItem.productId === productId);

    if (!product || !item) return;

    setSelectedProduct(product);
    setQuantity(item.quantity);
    setUnitPrice(item.unitPrice);
    setError(null);
  };

  const handleDeleteItem = (productId: number) => {
    removeItem(productId);
  };

  const handleCreateSale = useCallback(async () => {
    if (cart.items.length === 0) {
      setError("Ajoutez au moins un article a la vente.");
      return;
    }

    setCreating(true);
    setError(null);

    try {
      const saleData: SaleCreate = {
        client_id: selectedClientId,
        items: cart.items.map((item) => ({
          product_id: item.productId,
          quantity: item.quantity,
          unit_price: item.unitPrice,
        })),
      };

      const sale = await createSale(saleData);
      clearCart();
      navigate(`/sales/${sale.id}`);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Impossible de creer la vente.";
      setError(errorMessage);
    } finally {
      setCreating(false);
    }
  }, [cart.items, selectedClientId, clearCart, navigate]);

  const selectedClient = clients.find((client) => client.id === selectedClientId);
  const selectedTotal = quantity * unitPrice;
  const total = cart.items.reduce((sum, item) => sum + item.total, 0);

  if (loading) {
    return (
      <div>
        <Header title="Nouvelle vente" subtitle="Preparez rapidement le panier du client." />
        <div className="flex justify-center py-12">
          <Spinner size="lg" />
        </div>
      </div>
    );
  }

  return (
    <div>
      <Header title="Nouvelle vente" subtitle="Selectionnez, ajustez, encaissez." />

      {error && (
        <div className="mb-6">
          <ErrorMessage message={error} />
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-slate-100 p-2">
                  <User className="h-5 w-5 text-slate-600" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Client</h2>
                  <p className="text-sm text-slate-500">
                    {selectedClient ? selectedClient.name : "Vente comptoir par defaut"}
                  </p>
                </div>
              </div>
              <Button variant="secondary" size="sm" onClick={() => setShowClientModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Client
              </Button>
            </div>
            <ClientSelector
              clients={clients}
              selectedClientId={selectedClientId}
              onSelectClient={handleSelectClient}
            />
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-slate-100 p-2">
                  <Package className="h-5 w-5 text-slate-600" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Article</h2>
                  <p className="text-sm text-slate-500">Tapez une reference ou choisissez dans la liste.</p>
                </div>
              </div>
              <Button variant="secondary" size="sm" onClick={() => setShowProductModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Produit
              </Button>
            </div>

            <ProductSearch
              products={products}
              loading={loading}
              onSelectProduct={handleSelectProduct}
              placeholder="Rechercher par nom ou reference"
            />

            {selectedProduct ? (
              <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-900">{selectedProduct.name}</h3>
                    <p className="text-sm text-slate-500">
                      {selectedProduct.reference} - Prix normal {formatCurrency(selectedProduct.normal_price)}
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setSelectedProduct(null)}>
                    Annuler
                  </Button>
                </div>

                <div className="grid gap-4 lg:grid-cols-[minmax(220px,1fr)_160px_160px]">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">Quantite</label>
                    <QuantityInput ref={quantityInputRef} value={quantity} onChange={setQuantity} />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">Prix</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={unitPrice}
                        onChange={(event) => setUnitPrice(parseFloat(event.target.value) || 0)}
                        className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-500/20"
                      />
                      <span className="text-sm text-slate-600">F</span>
                    </div>
                  </div>

                  <div className="flex flex-col justify-end">
                    <div className="mb-2 text-sm text-slate-500">Total ligne</div>
                    <div className="mb-3 text-xl font-bold text-slate-900">
                      {formatCurrency(selectedTotal)}
                    </div>
                    <Button onClick={handleAddItem} disabled={quantity <= 0 || unitPrice < 0}>
                      <ShoppingCart className="mr-2 h-4 w-4" />
                      Ajouter
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-5 rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                Selectionnez un produit pour saisir quantite et prix sur une seule ligne.
              </div>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-slate-900">Panier</h2>
                {isModified && (
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 border border-amber-200 animate-pulse">
                    Panier modifié
                  </span>
                )}
              </div>
            </div>
            <SaleItemsList
              items={cart.items}
              onUpdateQuantity={(productId, qty) => updateItem(productId, { quantity: qty })}
              onEditItem={handleEditItem}
              onDeleteItem={handleDeleteItem}
              onClearCart={clearCart}
            />
          </section>
        </div>

        <aside className="xl:sticky xl:top-6 xl:self-start">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-3">
              <div className="rounded-lg bg-slate-100 p-2">
                <ShoppingCart className="h-5 w-5 text-slate-600" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">Resume</h2>
                <p className="text-sm text-slate-500">
                  {cart.items.length === 0 ? "Panier vide" : `${cart.items.length} article(s)`}
                </p>
              </div>
            </div>

            <SaleSummary total={total} itemCount={cart.items.length} />

            <Button
              onClick={handleCreateSale}
              disabled={cart.items.length === 0 || creating}
              isLoading={creating}
              className="mt-5 w-full"
              size="lg"
            >
              Creer la vente
            </Button>
          </div>
        </aside>
      </div>

      {/* Sticky bottom bar for mobile/tablet screens */}
      {cart.items.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white p-4 shadow-lg xl:hidden flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500">{cart.items.length} article(s)</p>
            <p className="text-lg font-bold text-slate-900">{formatCurrency(total)}</p>
          </div>
          <Button
            onClick={handleCreateSale}
            disabled={creating}
            isLoading={creating}
            className="flex-1 max-w-[200px]"
            size="md"
          >
            Créer la vente
          </Button>
        </div>
      )}

      {/* Padding space to prevent layout overlap with the sticky mobile bar */}
      {cart.items.length > 0 && <div className="h-20 xl:hidden" />}

      {showProductModal && (
        <ProductFormModal
          isOpen={showProductModal}
          onClose={() => setShowProductModal(false)}
          onCreated={handleProductCreated}
        />
      )}

      {showClientModal && (
        <ClientFormModal
          isOpen={showClientModal}
          onClose={() => setShowClientModal(false)}
          onCreated={handleClientCreated}
        />
      )}
    </div>
  );
}
