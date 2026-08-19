import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Header } from "../../components/layout/Header";
import { Button } from "../../components/ui/Button";
import { Spinner } from "../../components/ui/Spinner";
import { ErrorMessage } from "../../components/ui/ErrorMessage";
import { Modal } from "../../components/ui/Modal";
import { Input } from "../../components/ui/Input";
import { getSale, getSalePayments, addPayment, deletePayment, downloadInvoice, addSaleItem, updateSaleItem, deleteSaleItem, getProducts } from "../../services/api";
import { Sale, Payment, PaymentMethod } from "../../types";
import { formatCurrency } from "../../utils/formatters";
import { ArrowLeft, CheckCircle, Plus, Trash2, Download, Edit } from "lucide-react";
import { Product } from "../../types";

export default function SaleDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [sale, setSale] = useState<Sale | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Payment modal state
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [addingPayment, setAddingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  
  // Delete confirmation state
  const [paymentToDelete, setPaymentToDelete] = useState<Payment | null>(null);
  const [deletingPayment, setDeletingPayment] = useState(false);
  
  // Item editing state
  const [products, setProducts] = useState<Product[]>([]);
  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [showEditItemModal, setShowEditItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [itemProductId, setItemProductId] = useState<number | null>(null);
  const [itemQuantity, setItemQuantity] = useState("");
  const [itemUnitPrice, setItemUnitPrice] = useState("");
  const [itemError, setItemError] = useState<string | null>(null);
  const [savingItem, setSavingItem] = useState(false);
  const [downloadingInvoice, setDownloadingInvoice] = useState(false);

  const loadSaleData = () => {
    if (!id) return;
    
    setLoading(true);
    setError(null);
    Promise.all([
      getSale(parseInt(id)),
      getSalePayments(parseInt(id))
    ])
      .then(([saleData, paymentsData]) => {
        setSale(saleData);
        setPayments(paymentsData);
      })
      .catch(() => setError("Impossible de charger les détails de la vente."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSaleData();
    loadProducts();
  }, [id]);

  const loadProducts = () => {
    getProducts()
      .then(setProducts)
      .catch(() => console.error("Failed to load products"));
  };

  const handleAddPayment = async () => {
    if (!sale || !id) return;
    
    const amount = parseFloat(paymentAmount);
    const remaining = parseFloat(sale.remaining_amount || "0");
    
    // Frontend validation
    if (isNaN(amount) || amount <= 0) {
      setPaymentError("Le montant doit être supérieur à 0");
      return;
    }
    
    if (amount > remaining) {
      setPaymentError(`Le montant ne peut pas dépasser le reste à payer (${formatCurrency(remaining)})`);
      return;
    }
    
    setAddingPayment(true);
    setPaymentError(null);
    
    try {
      await addPayment(parseInt(id), {
        sale_id: parseInt(id),
        amount,
        payment_method: paymentMethod,
      });
      
      // Reload data
      await loadSaleData();
      
      // Reset and close modal
      setPaymentAmount("");
      setPaymentMethod("cash");
      setShowPaymentModal(false);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Impossible d'ajouter le paiement. Veuillez réessayer.";
      setPaymentError(errorMessage);
    } finally {
      setAddingPayment(false);
    }
  };

  const handleDeletePayment = async () => {
    if (!paymentToDelete || !id) return;
    
    setDeletingPayment(true);
    
    try {
      await deletePayment(parseInt(id), paymentToDelete.id);
      
      // Reload data
      await loadSaleData();
      
      // Close confirmation
      setPaymentToDelete(null);
    } catch (err) {
      console.error("Failed to delete payment:", err);
    } finally {
      setDeletingPayment(false);
    }
  };

  const handleDownloadInvoice = async () => {
    if (!sale || !id) return;
    
    setDownloadingInvoice(true);
    try {
      await downloadInvoice(parseInt(id), sale.invoice_number);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Impossible de télécharger la facture.";
      setError(errorMessage);
    } finally {
      setDownloadingInvoice(false);
    }
  };

  const handleAddItem = async () => {
    if (!id || !itemProductId) return;
    
    const quantity = parseInt(itemQuantity);
    const unitPrice = parseFloat(itemUnitPrice);
    
    if (isNaN(quantity) || quantity <= 0) {
      setItemError("La quantité doit être supérieure à 0");
      return;
    }
    
    if (isNaN(unitPrice) || unitPrice < 0) {
      setItemError("Le prix unitaire doit être positif");
      return;
    }
    
    setSavingItem(true);
    setItemError(null);
    
    try {
      await addSaleItem(parseInt(id), {
        product_id: itemProductId,
        quantity,
        unit_price: unitPrice,
      });
      
      await loadSaleData();
      
      setItemProductId(null);
      setItemQuantity("");
      setItemUnitPrice("");
      setShowAddItemModal(false);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Impossible d'ajouter l'article. Veuillez réessayer.";
      setItemError(errorMessage);
    } finally {
      setSavingItem(false);
    }
  };

  const handleEditItem = (item: any) => {
    setEditingItem(item);
    setItemProductId(item.product_id);
    setItemQuantity(item.quantity.toString());
    setItemUnitPrice(parseFloat(item.unit_price).toString());
    setShowEditItemModal(true);
  };

  const handleUpdateItem = async () => {
    if (!id || !editingItem) return;
    
    const quantity = parseInt(itemQuantity);
    const unitPrice = parseFloat(itemUnitPrice);
    
    if (isNaN(quantity) || quantity <= 0) {
      setItemError("La quantité doit être supérieure à 0");
      return;
    }
    
    if (isNaN(unitPrice) || unitPrice < 0) {
      setItemError("Le prix unitaire doit être positif");
      return;
    }
    
    setSavingItem(true);
    setItemError(null);
    
    try {
      await updateSaleItem(parseInt(id), editingItem.id, {
        quantity,
        unit_price: unitPrice,
      });
      
      await loadSaleData();
      
      setEditingItem(null);
      setItemProductId(null);
      setItemQuantity("");
      setItemUnitPrice("");
      setShowEditItemModal(false);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Impossible de modifier l'article. Veuillez réessayer.";
      setItemError(errorMessage);
    } finally {
      setSavingItem(false);
    }
  };

  const handleDeleteItem = async (item: any) => {
    if (!id) return;
    
    if (!confirm(`Êtes-vous sûr de vouloir supprimer ${item.product_name} ?`)) {
      return;
    }
    
    try {
      await deleteSaleItem(parseInt(id), item.id);
      await loadSaleData();
    } catch (err) {
      console.error("Failed to delete item:", err);
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "unpaid":
        return "Non payé";
      case "partially_paid":
        return "Partiellement payé";
      case "paid":
        return "Payé";
      case "cancelled":
        return "Annulé";
      default:
        return status;
    }
  };

  const getPaymentMethodLabel = (method: PaymentMethod) => {
    switch (method) {
      case "cash":
        return "Espèces";
      case "mobile_money":
        return "Mobile Money";
      case "card":
        return "Carte";
      case "bank_transfer":
        return "Virement";
      case "other":
        return "Autre";
      default:
        return method;
    }
  };

  if (loading) {
    return (
      <div>
        <Header
          title="Détails de la vente"
          subtitle="Consultez les détails de la vente"
        />
        <div className="flex justify-center py-12">
          <Spinner size="lg" />
        </div>
      </div>
    );
  }

  if (error || !sale) {
    return (
      <div>
        <Header
          title="Détails de la vente"
          subtitle="Consultez les détails de la vente"
        />
        <ErrorMessage 
          message={error || "Vente non trouvée"} 
          onRetry={() => window.location.reload()} 
        />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-8">
        <Button variant="ghost" onClick={() => navigate("/sales")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Retour
        </Button>
        <Header
          title={`Vente ${sale.invoice_number}`}
          subtitle="Consultez les détails de la vente"
        />
      </div>

      <div className="max-w-3xl">
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm p-6 mb-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-green-100 rounded-full">
              <CheckCircle className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-slate-900">Vente créée avec succès</h2>
              <p className="text-sm text-slate-500">
                {new Date(sale.created_at).toLocaleString('fr-FR')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div>
              <div className="text-sm text-slate-500">Numéro de facture</div>
              <div className="font-semibold text-slate-900">{sale.invoice_number}</div>
            </div>
            <div>
              <div className="text-sm text-slate-500">Statut</div>
              <div className="font-semibold text-slate-900 capitalize">{sale.status}</div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-slate-900">Articles</h3>
              <Button size="sm" onClick={() => setShowAddItemModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Ajouter un article
              </Button>
            </div>
            <div className="space-y-3">
              {sale.items.map((item) => (
                <div key={item.id} className="flex justify-between items-center py-3 border-b border-slate-100 last:border-0">
                  <div className="flex-1">
                    <div className="font-medium text-slate-900">{item.product_name}</div>
                    <div className="text-sm text-slate-500">
                      {item.quantity} pcs × {formatCurrency(item.unit_price)}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="font-semibold text-slate-900">
                      {formatCurrency(item.line_total)}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditItem(item)}
                      className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteItem(item)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-6 mt-6">
            <h3 className="font-semibold text-slate-900 mb-4">Résumé financier</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-slate-600">Total</span>
                <span className="font-semibold text-slate-900">{formatCurrency(sale.total_amount)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600">Déjà payé</span>
                <span className="font-semibold text-green-600">{formatCurrency(sale.amount_paid)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600">Reste à payer</span>
                <span className="font-semibold text-orange-600">{formatCurrency(sale.remaining_amount || "0")}</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                <span className="text-slate-600">Statut</span>
                <span className="font-semibold text-slate-900">{getStatusLabel(sale.status)}</span>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-6 mt-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-slate-900">Paiements</h3>
              {parseFloat(sale.remaining_amount || "0") > 0 && (
                <Button size="sm" onClick={() => setShowPaymentModal(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Ajouter un paiement
                </Button>
              )}
            </div>
            
            {payments.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                Aucun paiement enregistré
              </div>
            ) : (
              <div className="space-y-3">
                {payments.map((payment) => (
                  <div key={payment.id} className="flex justify-between items-center py-3 border-b border-slate-100 last:border-0">
                    <div>
                      <div className="font-medium text-slate-900">
                        {formatCurrency(payment.amount)}
                      </div>
                      <div className="text-sm text-slate-500">
                        {new Date(payment.payment_date).toLocaleDateString('fr-FR')} — {getPaymentMethodLabel(payment.payment_method)}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setPaymentToDelete(payment)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex gap-3">
          <Button onClick={handleDownloadInvoice} variant="secondary" disabled={downloadingInvoice} isLoading={downloadingInvoice}>
            <Download className="mr-2 h-4 w-4" />
            {downloadingInvoice ? "Téléchargement..." : "Télécharger la facture PDF"}
          </Button>
          <Button onClick={() => navigate("/sales/new")} variant="secondary">
            Nouvelle vente
          </Button>
          <Button onClick={() => navigate("/sales")}>
            Retour aux ventes
          </Button>
        </div>
      </div>

      {/* Add Payment Modal */}
      <Modal
        isOpen={showPaymentModal}
        onClose={() => {
          setShowPaymentModal(false);
          setPaymentAmount("");
          setPaymentMethod("cash");
          setPaymentError(null);
        }}
        title="Ajouter un paiement"
      >
        <div className="space-y-4">
          {sale && (
            <div className="bg-slate-50 p-3 rounded-lg">
              <div className="text-sm text-slate-600">Reste à payer</div>
              <div className="font-semibold text-slate-900">{formatCurrency(sale.remaining_amount || "0")}</div>
            </div>
          )}
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Montant
            </label>
            <Input
              type="number"
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(e.target.value)}
              placeholder="Montant du paiement"
              min="0"
              step="0.01"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Moyen de paiement
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="cash">Espèces</option>
              <option value="mobile_money">Mobile Money</option>
              <option value="card">Carte</option>
              <option value="bank_transfer">Virement</option>
              <option value="other">Autre</option>
            </select>
          </div>
          
          {paymentError && (
            <div className="text-sm text-red-600">{paymentError}</div>
          )}
          
          <div className="flex gap-3 pt-4">
            <Button
              variant="secondary"
              onClick={() => {
                setShowPaymentModal(false);
                setPaymentAmount("");
                setPaymentMethod("cash");
                setPaymentError(null);
              }}
              disabled={addingPayment}
            >
              Annuler
            </Button>
            <Button
              onClick={handleAddPayment}
              disabled={addingPayment || !paymentAmount}
            >
              {addingPayment ? "Enregistrement..." : "Enregistrer"}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Payment Confirmation Modal */}
      <Modal
        isOpen={paymentToDelete !== null}
        onClose={() => setPaymentToDelete(null)}
        title="Supprimer le paiement"
      >
        <div className="space-y-4">
          <p className="text-slate-600">
            Êtes-vous sûr de vouloir supprimer ce paiement de {paymentToDelete ? formatCurrency(paymentToDelete.amount) : ""} ?
          </p>
          
          <div className="flex gap-3 pt-4">
            <Button
              variant="secondary"
              onClick={() => setPaymentToDelete(null)}
              disabled={deletingPayment}
            >
              Annuler
            </Button>
            <Button
              onClick={handleDeletePayment}
              disabled={deletingPayment}
              className="bg-red-600 hover:bg-red-700"
            >
              {deletingPayment ? "Suppression..." : "Supprimer"}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Add Item Modal */}
      <Modal
        isOpen={showAddItemModal}
        onClose={() => {
          setShowAddItemModal(false);
          setItemProductId(null);
          setItemQuantity("");
          setItemUnitPrice("");
          setItemError(null);
        }}
        title="Ajouter un article"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Produit
            </label>
            <select
              value={itemProductId || ""}
              onChange={(e) => setItemProductId(e.target.value ? parseInt(e.target.value) : null)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Sélectionner un produit</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} - {formatCurrency(product.normal_price)}
                </option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Quantité
            </label>
            <Input
              type="number"
              value={itemQuantity}
              onChange={(e) => setItemQuantity(e.target.value)}
              placeholder="Quantité"
              min="1"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Prix unitaire
            </label>
            <Input
              type="number"
              value={itemUnitPrice}
              onChange={(e) => setItemUnitPrice(e.target.value)}
              placeholder="Prix unitaire"
              min="0"
              step="0.01"
            />
          </div>
          
          {itemError && (
            <div className="text-sm text-red-600">{itemError}</div>
          )}
          
          <div className="flex gap-3 pt-4">
            <Button
              variant="secondary"
              onClick={() => {
                setShowAddItemModal(false);
                setItemProductId(null);
                setItemQuantity("");
                setItemUnitPrice("");
                setItemError(null);
              }}
              disabled={savingItem}
            >
              Annuler
            </Button>
            <Button
              onClick={handleAddItem}
              disabled={savingItem || !itemProductId || !itemQuantity || !itemUnitPrice}
            >
              {savingItem ? "Ajout..." : "Ajouter"}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit Item Modal */}
      <Modal
        isOpen={showEditItemModal}
        onClose={() => {
          setShowEditItemModal(false);
          setEditingItem(null);
          setItemProductId(null);
          setItemQuantity("");
          setItemUnitPrice("");
          setItemError(null);
        }}
        title="Modifier l'article"
      >
        <div className="space-y-4">
          {editingItem && (
            <div className="bg-slate-50 p-3 rounded-lg">
              <div className="text-sm text-slate-600">Produit</div>
              <div className="font-semibold text-slate-900">{editingItem.product_name}</div>
            </div>
          )}
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Quantité
            </label>
            <Input
              type="number"
              value={itemQuantity}
              onChange={(e) => setItemQuantity(e.target.value)}
              placeholder="Quantité"
              min="1"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Prix unitaire
            </label>
            <Input
              type="number"
              value={itemUnitPrice}
              onChange={(e) => setItemUnitPrice(e.target.value)}
              placeholder="Prix unitaire"
              min="0"
              step="0.01"
            />
          </div>
          
          {itemError && (
            <div className="text-sm text-red-600">{itemError}</div>
          )}
          
          <div className="flex gap-3 pt-4">
            <Button
              variant="secondary"
              onClick={() => {
                setShowEditItemModal(false);
                setEditingItem(null);
                setItemProductId(null);
                setItemQuantity("");
                setItemUnitPrice("");
                setItemError(null);
              }}
              disabled={savingItem}
            >
              Annuler
            </Button>
            <Button
              onClick={handleUpdateItem}
              disabled={savingItem || !itemQuantity || !itemUnitPrice}
            >
              {savingItem ? "Modification..." : "Modifier"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
