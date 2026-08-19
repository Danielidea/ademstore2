import React, { createContext, useContext, useState, useEffect } from 'react';

interface CartItem {
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  total: number;
  displayQuantity?: string;
}

interface CartState {
  clientId: number | null;
  items: CartItem[];
}

interface CartContextType {
  cart: CartState;
  setClient: (id: number | null) => void;
  addItem: (item: CartItem) => void;
  updateItem: (productId: number, updates: Partial<CartItem>) => void;
  removeItem: (productId: number) => void;
  clearCart: () => void;
  isModified: boolean;
}

const CartContext = createContext<CartContextType>(null!);

const CART_STORAGE_KEY = 'ademstore_cart';

export const CartProvider = ({ children }: { children: React.ReactNode }) => {
  const [cart, setCart] = useState<CartState>(() => {
    const saved = localStorage.getItem(CART_STORAGE_KEY);
    return saved ? JSON.parse(saved) : { clientId: null, items: [] };
  });
  const [isModified, setIsModified] = useState(false);

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  }, [cart]);

  const setClient = (clientId: number | null) => {
    setCart(prev => ({ ...prev, clientId }));
    setIsModified(true);
  };

  const addItem = (item: CartItem) => {
    setCart(prev => {
      const existingIndex = prev.items.findIndex(it => it.productId === item.productId);
      if (existingIndex === -1) {
        return { ...prev, items: [...prev.items, item] };
      }
      return {
        ...prev,
        items: prev.items.map((it, index) => {
          if (index === existingIndex) {
            const newQty = it.quantity + item.quantity;
            return {
              ...it,
              quantity: newQty,
              unitPrice: item.unitPrice,
              total: newQty * item.unitPrice,
              displayQuantity: undefined
            };
          }
          return it;
        })
      };
    });
    setIsModified(true);
  };

  const updateItem = (productId: number, updates: Partial<CartItem>) => {
    setCart(prev => ({
      ...prev,
      items: prev.items.map(it => {
        if (it.productId === productId) {
          const merged = { ...it, ...updates };
          return {
            ...merged,
            total: merged.quantity * merged.unitPrice,
            displayQuantity: undefined
          };
        }
        return it;
      })
    }));
    setIsModified(true);
  };

  const removeItem = (productId: number) => {
    setCart(prev => ({ ...prev, items: prev.items.filter(it => it.productId !== productId) }));
    setIsModified(true);
  };

  const clearCart = () => {
    setCart({ clientId: null, items: [] });
    setIsModified(false);
  };

  return (
    <CartContext.Provider value={{ cart, setClient, addItem, updateItem, removeItem, clearCart, isModified }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
