import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  CheckCircle2,
  Trash2,
  Clock,
  IndianRupee,
  ShoppingCart,
  Leaf,
  Percent,
  CalendarDays,
  Check,
  RefreshCw,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { DAYS_OF_WEEK } from '../data/recipes';
import { usePantry } from '../context/PantryContext';
import { FadeInUp, StaggerList, StaggerItem, InteractiveCard } from '../components/MotionPrimitives';

const DONUT_COLORS = ['#10b981', '#080808'];

export default function Analytics() {
  const { mealPlans, shoppingList, loadingDb, dbError, refreshData, notify } = usePantry();
  const [busyId, setBusyId] = useState(null);
  const [clearingBought, setClearingBought] = useState(false);
  const [actionError, setActionError] = useState('');

  const safeMealPlans = useMemo(() => (Array.isArray(mealPlans) ? mealPlans : []), [mealPlans]);
  const safeShoppingList = useMemo(
    () => (Array.isArray(shoppingList) ? shoppingList : []),
    [shoppingList]
  );

  const handleToggleMealStatus = async (meal) => {
    const nextStatus = meal.status === 'Cooked' ? 'Planned' : 'Cooked';
    setBusyId(`meal-${meal.id}`);
    setActionError('');
    try {
      const res = await fetch('/api/items', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'meal_plan',
          id: meal.id,
          status: nextStatus,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Failed to update meal status (${res.status}).`);
      await refreshData();
      notify('success', `Marked "${meal.recipe_title}" as ${nextStatus}.`);
    } catch (err) {
      setActionError(err.message);
      notify('error', err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteMeal = async (id) => {
    setBusyId(`meal-${id}`);
    setActionError('');
    try {
      const res = await fetch(`/api/items?type=meal_plan&id=${id}`, {
        method: 'DELETE',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Failed to delete meal (${res.status}).`);
      await refreshData();
      notify('success', 'Removed meal from weekly planner.');
    } catch (err) {
      setActionError(err.message);
      notify('error', err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleBought = async (item) => {
    setBusyId(`shop-${item.id}`);
    setActionError('');
    try {
      const res = await fetch('/api/items', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'shopping_item',
          id: item.id,
          bought: !item.bought,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Failed to update shopping item (${res.status}).`);
      await refreshData();
      notify(
        'success',
        !item.bought
          ? `Checked off "${item.ingredient_name}".`
          : `Unchecked "${item.ingredient_name}".`
      );
    } catch (err) {
      setActionError(err.message);
      notify('error', err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleClearBought = async () => {
    setClearingBought(true);
    setActionError('');
    try {
      const res = await fetch('/api/items?type=shopping_item&clearBought=true', {
        method: 'DELETE',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Failed to clear bought items (${res.status}).`);
      await refreshData();
      notify('success', 'Cleared bought items from shopping list.');
    } catch (err) {
      setActionError(err.message);
      notify('error', err.message);
    } finally {
      setClearingBought(false);
    }
  };

  const metrics = useMemo(() => {
    let totalMatched = 0;
    let totalMissing = 0;
    let totalSavings = 0;

    for (const plan of safeMealPlans) {
      const matchedArr = Array.isArray(plan?.matched_ingredients) ? plan.matched_ingredients : [];
      const missingArr = Array.isArray(plan?.missing_ingredients) ? plan.missing_ingredients : [];
      totalMatched += matchedArr.length;
      totalMissing += missingArr.length;
      totalSavings += Number(plan?.estimated_savings_inr) || 0;
    }

    const totalIngredients = totalMatched + totalMissing;
    const matchCoveragePct =
      totalIngredients > 0 ? Math.round((totalMatched / totalIngredients) * 100) : 0;
    const wastePreventedKg = Number((totalMatched * 0.18).toFixed(1));

    const dailySavingsData = DAYS_OF_WEEK.map((day) => {
      const dayPlans = safeMealPlans.filter((p) => p?.day_of_week === day);
      const savings = dayPlans.reduce((sum, p) => sum + (Number(p?.estimated_savings_inr) || 0), 0);
      return {
        day: day.slice(0, 3),
        savings,
        meals: dayPlans.length,
      };
    });

    const donutData =
      totalIngredients > 0
        ? [
            { name: 'Pantry Matched', value: totalMatched },
            { name: 'Missing Groceries', value: totalMissing },
          ]
        : [
            { name: 'Pantry Matched', value: 0 },
            { name: 'Missing Groceries', value: 0 },
          ];

    return {
      matchCoveragePct,
      wastePreventedKg,
      totalSavings,
      totalMatched,
      totalMissing,
      dailySavingsData,
      donutData,
      hasIngredientData: totalIngredients > 0,
    };
  }, [safeMealPlans]);

  const sortedMeals = useMemo(() => {
    const order = new Map(DAYS_OF_WEEK.map((d, idx) => [d, idx]));
    return [...safeMealPlans].sort(
      (a, b) => (order.get(a?.day_of_week) ?? 99) - (order.get(b?.day_of_week) ?? 99)
    );
  }, [safeMealPlans]);

  const boughtCount = safeShoppingList.filter((i) => i?.bought).length;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12">
      <FadeInUp className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#e0e0e0] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#146ef5]">
            Weekly Planner &amp; Insights
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#080808] mt-1">
            Schedule, Shopping List &amp; Zero-Waste Metrics
          </h1>
        </div>
        <button
          type="button"
          onClick={refreshData}
          disabled={loadingDb}
          className="inline-flex items-center justify-center gap-2 px-5 h-[48px] rounded-[4px] border border-[#e0e0e0] bg-white hover:bg-[#fafafa] text-sm font-medium text-[#080808] transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${loadingDb ? 'animate-spin' : ''}`} strokeWidth={1.75} />
          <span>Sync</span>
        </button>
      </FadeInUp>

      {(dbError || actionError) && (
        <div
          role="alert"
          className="rounded-[8px] border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-[#d92d20] flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
          <span>{actionError || dbError}</span>
        </div>
      )}

      {/* Smart Zero-Waste & Budget KPI Strip */}
      <StaggerList className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StaggerItem>
          <InteractiveCard className="p-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#080808]/60">
                Pantry Match Coverage
              </span>
              <Percent className="w-4 h-4 text-[#146ef5]" strokeWidth={1.75} />
            </div>
            <p className="font-display text-3xl font-extrabold text-[#080808] tabular-nums">
              {metrics.matchCoveragePct}%
            </p>
            <p className="text-xs text-[#080808]/55 tabular-nums">
              {metrics.totalMatched} pantry items used vs. {metrics.totalMissing} missing
            </p>
          </InteractiveCard>
        </StaggerItem>

        <StaggerItem>
          <InteractiveCard className="p-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#080808]/60">
                Food Waste Prevented
              </span>
              <Leaf className="w-4 h-4 text-[#10b981]" strokeWidth={1.75} />
            </div>
            <p className="font-display text-3xl font-extrabold text-[#080808] tabular-nums">
              {metrics.wastePreventedKg} kg
            </p>
            <p className="text-xs text-[#080808]/55">
              Estimated shelf produce rescued from spoilage
            </p>
          </InteractiveCard>
        </StaggerItem>

        <StaggerItem>
          <InteractiveCard className="p-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#080808]/60">
                Money Saved vs. Takeout
              </span>
              <IndianRupee className="w-4 h-4 text-[#146ef5]" strokeWidth={1.75} />
            </div>
            <p className="font-display text-3xl font-extrabold text-[#080808] tabular-nums">
              ₹{metrics.totalSavings.toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-[#080808]/55 tabular-nums">
              Across {safeMealPlans.length} planned meal{safeMealPlans.length === 1 ? '' : 's'}
            </p>
          </InteractiveCard>
        </StaggerItem>
      </StaggerList>

      {/* Weekly Meal Planner + Auto Shopping List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Weekly Meal Planner (Mon-Sun) */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#080808] flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-[#146ef5]" strokeWidth={1.75} />
              <span>Weekly Meal Planner (Mon–Sun)</span>
            </h2>
            <Link
              to="/workspace"
              className="text-xs font-semibold text-[#146ef5] hover:text-[#2f7bf6] inline-flex items-center gap-1 min-h-[44px]"
            >
              <span>Add Meals</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
            </Link>
          </div>

          {sortedMeals.length === 0 ? (
            <div className="bg-[#fafafa] border border-[#e0e0e0] rounded-[8px] p-10 text-center space-y-4">
              <p className="font-display text-base font-bold text-[#080808]">
                No meals scheduled yet
              </p>
              <p className="text-sm text-[#080808]/60 max-w-md mx-auto">
                Select your pantry items in the Pantry Finder and add a recipe to any day.
              </p>
              <Link
                to="/workspace"
                className="inline-flex items-center justify-center gap-2 px-6 h-[48px] rounded-[4px] bg-[#146ef5] hover:bg-[#2f7bf6] text-white text-sm font-medium transition-colors"
              >
                <span>Open Pantry Finder</span>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {sortedMeals.map((meal) => {
                const isCooked = meal.status === 'Cooked';
                const isBusy = busyId === `meal-${meal.id}`;

                return (
                  <div
                    key={meal.id}
                    className="bg-white border border-[#e0e0e0] rounded-[8px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full px-3 py-0.5 text-xs font-semibold bg-[#fafafa] border border-[#e0e0e0] text-[#080808]">
                          {meal.day_of_week}
                        </span>
                        <span
                          className={`rounded-full px-3 py-0.5 text-xs font-semibold border ${
                            isCooked
                              ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25'
                              : 'bg-amber-500/10 text-amber-700 border-amber-500/25'
                          }`}
                        >
                          {meal.status}
                        </span>
                        <span className="text-xs text-[#080808]/60 tabular-nums inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                          {meal.cook_time_mins}m
                        </span>
                      </div>

                      <h3 className="font-display text-base font-bold text-[#080808]">
                        {meal.recipe_title}
                      </h3>
                      <p className="text-xs text-[#080808]/60 tabular-nums">
                        {meal.dietary_tag} &middot; Saves ₹{meal.estimated_savings_inr}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleMealStatus(meal)}
                        className={`inline-flex items-center justify-center gap-1.5 px-4 h-[44px] rounded-[4px] text-xs font-medium border transition-colors ${
                          isCooked
                            ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25 hover:bg-emerald-500/20'
                            : 'bg-[#146ef5] hover:bg-[#2f7bf6] text-white border-[#146ef5]'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />
                        <span>{isCooked ? 'Cooked' : 'Mark Cooked'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDeleteMeal(meal.id)}
                        aria-label={`Delete ${meal.recipe_title}`}
                        className="inline-flex items-center justify-center w-11 h-11 rounded-[4px] border border-[#e0e0e0] bg-white hover:bg-rose-500/10 hover:text-[#d92d20] hover:border-rose-500/30 text-[#080808]/70 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Auto-Generated Missing Grocery Shopping List */}
        <section className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#080808] flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-[#146ef5]" strokeWidth={1.75} />
              <span>Missing Grocery List</span>
            </h2>

            {boughtCount > 0 && (
              <button
                type="button"
                disabled={clearingBought}
                onClick={handleClearBought}
                className="inline-flex items-center gap-1.5 px-3.5 h-[44px] rounded-[4px] border border-rose-500/30 bg-rose-500/10 text-[#d92d20] hover:bg-rose-500/15 text-xs font-semibold"
              >
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Clear Bought ({boughtCount})</span>
              </button>
            )}
          </div>

          <div className="bg-white border border-[#e0e0e0] rounded-[8px] p-5">
            {safeShoppingList.length === 0 ? (
              <div className="py-10 text-center space-y-1">
                <p className="font-display text-sm font-bold text-[#080808]">
                  Shopping list is clear
                </p>
                <p className="text-xs text-[#080808]/60">
                  Send missing ingredients from any recipe card in the Pantry Finder.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#e0e0e0]">
                {safeShoppingList.map((item) => {
                  const isBusy = busyId === `shop-${item.id}`;
                  return (
                    <li key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleBought(item)}
                        className="flex items-center gap-3 text-left flex-1 min-h-[44px]"
                      >
                        <span
                          className={`w-5 h-5 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors ${
                            item.bought
                              ? 'bg-[#10b981] border-[#10b981] text-white'
                              : 'bg-white border-[#e0e0e0]'
                          }`}
                        >
                          {item.bought && <Check className="w-3.5 h-3.5" strokeWidth={2.25} />}
                        </span>
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-semibold truncate ${
                              item.bought ? 'line-through text-[#080808]/45' : 'text-[#080808]'
                            }`}
                          >
                            {item.ingredient_name}
                          </p>
                          <p className="text-xs text-[#080808]/50 truncate">
                            For {item.recipe_source}
                          </p>
                        </div>
                      </button>

                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border shrink-0 ${
                          item.bought
                            ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25'
                            : 'bg-rose-500/10 text-[#d92d20] border-rose-500/25'
                        }`}
                      >
                        {item.bought ? 'Bought' : 'Needed'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Recharts Smart Zero-Waste & Budget Analysis */}
      <section className="space-y-6">
        <h2 className="font-display text-xl font-bold text-[#080808]">
          Zero-Waste &amp; Savings Breakdown
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-[#e0e0e0] rounded-[8px] p-6 space-y-4 min-w-0">
            <div>
              <h3 className="font-display text-sm font-bold text-[#080808]">
                Weekly Takeout Savings (₹)
              </h3>
              <p className="text-xs text-[#080808]/55">
                Estimated savings per day from home-cooked planned meals
              </p>
            </div>
            <div className="h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.dailySavingsData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#080808' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#080808' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(val) => [`₹${val}`, 'Savings']}
                    contentStyle={{
                      borderRadius: '4px',
                      border: '1px solid #e0e0e0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="savings" fill="#146ef5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-[#e0e0e0] rounded-[8px] p-6 space-y-4 min-w-0">
            <div>
              <h3 className="font-display text-sm font-bold text-[#080808]">
                Pantry Match Coverage Ratio
              </h3>
              <p className="text-xs text-[#080808]/55">
                Ingredients already in your kitchen vs. missing items across planned meals
              </p>
            </div>
            <div className="h-64 w-full min-w-0 flex items-center justify-center">
              {!metrics.hasIngredientData ? (
                <p className="text-sm text-[#080808]/50">
                  Add a meal to your weekly plan to visualize ingredient coverage.
                </p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={metrics.donutData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={88}
                      paddingAngle={3}
                    >
                      {metrics.donutData.map((entry, idx) => (
                        <Cell key={entry.name} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: '4px',
                        border: '1px solid #e0e0e0',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
