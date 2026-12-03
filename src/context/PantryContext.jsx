import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const PantryContext = createContext(null);
const STORAGE_KEY = 'rasoisync_pantry_v1';
const MEAL_PLANS_STORAGE_KEY = 'rasoisync_meal_plans_v1';
const SHOPPING_LIST_STORAGE_KEY = 'rasoisync_shopping_list_v1';

function readStorageArray(key) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return [];
}

function writeStorageArray(key, arr) {
  try {
    localStorage.setItem(key, JSON.stringify(arr));
  } catch {
    // Ignore storage errors
  }
}

export function PantryProvider({ children }) {
  const [selectedIngredients, setSelectedIngredients] = useState(() =>
    readStorageArray(STORAGE_KEY)
  );
  const [mealPlans, setMealPlans] = useState(() => readStorageArray(MEAL_PLANS_STORAGE_KEY));
  const [shoppingList, setShoppingList] = useState(() =>
    readStorageArray(SHOPPING_LIST_STORAGE_KEY)
  );
  const [loadingDb, setLoadingDb] = useState(false);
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
    writeStorageArray(STORAGE_KEY, selectedIngredients);
  }, [selectedIngredients]);

  const refreshData = useCallback(async () => {
    setLoadingDb(true);
    try {
      const res = await fetch('/api/items');
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data?.mealPlans) && Array.isArray(data?.shoppingList)) {
        setMealPlans(data.mealPlans);
        setShoppingList(data.shoppingList);
        writeStorageArray(MEAL_PLANS_STORAGE_KEY, data.mealPlans);
        writeStorageArray(SHOPPING_LIST_STORAGE_KEY, data.shoppingList);
        return;
      }
      // Seamless localStorage fallback when API/DB is unreachable
      setMealPlans(readStorageArray(MEAL_PLANS_STORAGE_KEY));
      setShoppingList(readStorageArray(SHOPPING_LIST_STORAGE_KEY));
    } catch {
      setMealPlans(readStorageArray(MEAL_PLANS_STORAGE_KEY));
      setShoppingList(readStorageArray(SHOPPING_LIST_STORAGE_KEY));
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
    setSelectedIngredients(Array.isArray(list) ? list : []);
  }, []);

  const addMealPlan = useCallback(
    async (payload) => {
      try {
        const res = await fetch('/api/items', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'meal_plan', ...payload }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data?.mealPlan) {
          await refreshData();
          return data.mealPlan;
        }
      } catch {
        // Fallback to localStorage below
      }

      const localMeal = {
        id: Date.now(),
        recipe_title: payload.recipe_title,
        matched_ingredients: Array.isArray(payload.matched_ingredients)
          ? payload.matched_ingredients
          : [],
        missing_ingredients: Array.isArray(payload.missing_ingredients)
          ? payload.missing_ingredients
          : [],
        cook_time_mins: Number(payload.cook_time_mins) || 15,
        dietary_tag: payload.dietary_tag || 'Hostel One-Pot',
        day_of_week: payload.day_of_week || 'Monday',
        estimated_savings_inr: Number(payload.estimated_savings_inr) || 0,
        status: 'Planned',
        created_at: new Date().toISOString(),
      };
      setMealPlans((prev) => {
        const next = [localMeal, ...(Array.isArray(prev) ? prev : [])];
        writeStorageArray(MEAL_PLANS_STORAGE_KEY, next);
        return next;
      });
      return localMeal;
    },
    [refreshData]
  );

  const addShoppingItems = useCallback(
    async (items) => {
      try {
        const res = await fetch('/api/items', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'shopping_items', items }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && Array.isArray(data?.added)) {
          await refreshData();
          return { added: data.added, skipped: data.skipped ?? 0 };
        }
      } catch {
        // Fallback to localStorage below
      }

      let added = [];
      let skipped = 0;
      setShoppingList((prev) => {
        const current = Array.isArray(prev) ? prev : [];
        const existingSet = new Set(
          current.map((i) => (i?.ingredient_name || '').toLowerCase())
        );
        const newEntries = [];
        for (const item of items) {
          const name = (item?.ingredient_name || '').trim();
          if (!name) continue;
          const key = name.toLowerCase();
          if (existingSet.has(key)) {
            skipped += 1;
            continue;
          }
          existingSet.add(key);
          newEntries.push({
            id: Date.now() + newEntries.length,
            ingredient_name: name,
            recipe_source: item?.recipe_source || 'Pantry Plan',
            bought: false,
            created_at: new Date().toISOString(),
          });
        }
        added = newEntries;
        const next = [...newEntries, ...current];
        writeStorageArray(SHOPPING_LIST_STORAGE_KEY, next);
        return next;
      });
      return { added, skipped };
    },
    [refreshData]
  );

  const toggleMealStatus = useCallback(
    async (meal) => {
      const nextStatus = meal.status === 'Cooked' ? 'Planned' : 'Cooked';
      try {
        const res = await fetch('/api/items', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'meal_plan', id: meal.id, status: nextStatus }),
        });
        if (res.ok) {
          await refreshData();
          return nextStatus;
        }
      } catch {
        // Fallback to localStorage below
      }

      setMealPlans((prev) => {
        const next = (Array.isArray(prev) ? prev : []).map((m) =>
          m.id === meal.id ? { ...m, status: nextStatus } : m
        );
        writeStorageArray(MEAL_PLANS_STORAGE_KEY, next);
        return next;
      });
      return nextStatus;
    },
    [refreshData]
  );

  const deleteMealPlan = useCallback(
    async (id) => {
      try {
        const res = await fetch(`/api/items?type=meal_plan&id=${id}`, {
          method: 'DELETE',
        });
        if (res.ok) {
          await refreshData();
          return;
        }
      } catch {
        // Fallback to localStorage below
      }

      setMealPlans((prev) => {
        const next = (Array.isArray(prev) ? prev : []).filter((m) => m.id !== id);
        writeStorageArray(MEAL_PLANS_STORAGE_KEY, next);
        return next;
      });
    },
    [refreshData]
  );

  const toggleShoppingBought = useCallback(
    async (item) => {
      const nextBought = !item.bought;
      try {
        const res = await fetch('/api/items', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'shopping_item', id: item.id, bought: nextBought }),
        });
        if (res.ok) {
          await refreshData();
          return nextBought;
        }
      } catch {
        // Fallback to localStorage below
      }

      setShoppingList((prev) => {
        const next = (Array.isArray(prev) ? prev : []).map((s) =>
          s.id === item.id ? { ...s, bought: nextBought } : s
        );
        writeStorageArray(SHOPPING_LIST_STORAGE_KEY, next);
        return next;
      });
      return nextBought;
    },
    [refreshData]
  );

  const clearBoughtItems = useCallback(async () => {
    try {
      const res = await fetch('/api/items?type=shopping_item&clearBought=true', {
        method: 'DELETE',
      });
      if (res.ok) {
        await refreshData();
        return;
      }
    } catch {
      // Fallback to localStorage below
    }

    setShoppingList((prev) => {
      const next = (Array.isArray(prev) ? prev : []).filter((s) => !s?.bought);
      writeStorageArray(SHOPPING_LIST_STORAGE_KEY, next);
      return next;
    });
  }, [refreshData]);

  return (
    <PantryContext.Provider
      value={{
        selectedIngredients,
        toggleIngredient,
        setIngredientsList,
        mealPlans,
        shoppingList,
        loadingDb,
        refreshData,
        addMealPlan,
        addShoppingItems,
        toggleMealStatus,
        deleteMealPlan,
        toggleShoppingBought,
        clearBoughtItems,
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
