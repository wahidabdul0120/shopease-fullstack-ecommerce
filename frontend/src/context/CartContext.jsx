import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client.js';
import { useAuth } from './AuthContext.jsx';

const CartContext = createContext(null);
const EMPTY = { items: [], totalItems: 0, subtotal: 0 };

export function CartProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [cart, setCart] = useState(EMPTY);
  // Id of the user whose cart has been fetched at least once. While it differs from the current
  // user, `loading` is true, so pages never mistake "not fetched yet" for "empty cart".
  const [loadedFor, setLoadedFor] = useState(null);

  const refresh = useCallback(async () => {
    try {
      setCart(await api.get('/cart'));
    } catch {
      setCart(EMPTY);
    } finally {
      setLoadedFor(userId);
    }
  }, [userId]);

  useEffect(() => {
    if (userId) refresh();
    else setCart(EMPTY);
  }, [userId, refresh]);

  const addItem = useCallback(async (productId, quantity = 1) => {
    setCart(await api.post('/cart/items', { productId, quantity }));
  }, []);

  const updateItem = useCallback(async (itemId, quantity) => {
    setCart(await api.put(`/cart/items/${itemId}`, { quantity }));
  }, []);

  const removeItem = useCallback(async (itemId) => {
    setCart(await api.del(`/cart/items/${itemId}`));
  }, []);

  const clearLocal = useCallback(() => setCart(EMPTY), []);

  const loading = Boolean(userId) && loadedFor !== userId;

  const value = useMemo(
    () => ({ cart, loading, refresh, addItem, updateItem, removeItem, clearLocal }),
    [cart, loading, refresh, addItem, updateItem, removeItem, clearLocal],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
