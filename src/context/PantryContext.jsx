import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const PantryContext = createContext(null);
const STORAGE_KEY = 'rasoisync_pantry_v1';

export function PantryProvider({ children }) {
  const [selectedIngredients, setSelectedIngredients] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  const [mealPlans, setMealPlans] = useState([]);
  const [shoppingList, setShoppingList] = useState([]);
  const [loadingDb, setLoadingDb] = useState(true);
  const [dbError, setDbError] = useState('');
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((type, message) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedIngredients));
    } catch {
      // Ignore storage errors
    }
  }, [selectedIngredients]);

  const refreshData = useCallback(async () => {
    setLoadingDb(true);
    setDbError('');
    try {
      const res = await fetch('/api/items');
      const data = await res.json().catch(() => ({}));
      setMealPlans(Array.isArray(data?.mealPlans) ? data.mealPlans : []);
      setShoppingList(Array.isArray(data?.shoppingList) ? data.shoppingList : []);
      if (!res.ok) {
        throw new Error(data?.error || `Failed to load planner data (${res.status}).`);
      }
    } catch (err) {
      setMealPlans((prev) => (Array.isArray(prev) ? prev : []));
      setShoppingList((prev) => (Array.isArray(prev) ? prev : []));
      setDbError(err?.message || 'Unable to connect to database.');
    } finally {
      setLoadingDb(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const toggleIngredient = useCallback((ingredient) => {
    const normalized = ingredient.trim();
    if (!normalized) return;
    setSelectedIngredients((prev) => {
      const exists = prev.some((item) => item.toLowerCase() === normalized.toLowerCase());
      if (exists) {
        return prev.filter((item) => item.toLowerCase() !== normalized.toLowerCase());
      }
      return [...prev, normalized];
    });
  }, []);

  const setIngredientsList = useCallback((list) => {
    setSelectedIngredients(list);
  }, []);

  return (
    <PantryContext.Provider
      value={{
        selectedIngredients,
        toggleIngredient,
        setIngredientsList,
        mealPlans,
        setMealPlans,
        shoppingList,
        setShoppingList,
        loadingDb,
        dbError,
        refreshData,
        toasts,
        notify,
        dismissToast,
      }}
    >
      {children}
    </PantryContext.Provider>
  );
}

export function usePantry() {
  const ctx = useContext(PantryContext);
  if (!ctx) {
    throw new Error('usePantry must be used inside PantryProvider');
  }
  return ctx;
}
