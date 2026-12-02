import { useState, useMemo } from 'react';
import {
  Check,
  Plus,
  Clock,
  Sparkles,
  CalendarPlus,
  ShoppingCart,
  Trash2,
  ChefHat,
  Wand2,
  Leaf,
  Loader2,
} from 'lucide-react';
import {
  PANTRY_INGREDIENTS,
  HOSTEL_STAPLES,
  DAYS_OF_WEEK,
  RECIPES,
} from '../data/recipes';
import { usePantry } from '../context/PantryContext';
import { FadeInUp, StaggerList, StaggerItem, InteractiveCard } from '../components/MotionPrimitives';

const TIME_FILTERS = [
  { id: 'all', label: 'All' },
  { id: '15', label: '≤15 min' },
  { id: '30', label: '≤30 min' },
];

const DIET_FILTERS = ['All', 'Pure Veg', 'High-Protein', 'Hostel One-Pot'];

export default function Workspace() {
  const {
    selectedIngredients,
    toggleIngredient,
    setIngredientsList,
    refreshData,
    notify,
  } = usePantry();

  const [customInput, setCustomInput] = useState('');
  const [timeFilter, setTimeFilter] = useState('all');
  const [dietFilter, setDietFilter] = useState('All');
  const [daySelections, setDaySelections] = useState({});
  const [busyRecipeId, setBusyRecipeId] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiRecipe, setAiRecipe] = useState(null);
  const [aiDay, setAiDay] = useState('Monday');
  const [savingAi, setSavingAi] = useState(false);

  const selectedSet = useMemo(
    () => new Set(selectedIngredients.map((item) => item.toLowerCase())),
    [selectedIngredients]
  );

  const allChipOptions = useMemo(() => {
    const baseLower = new Set(PANTRY_INGREDIENTS.map((i) => i.toLowerCase()));
    const customExtras = selectedIngredients.filter((i) => !baseLower.has(i.toLowerCase()));
    return [...PANTRY_INGREDIENTS, ...customExtras];
  }, [selectedIngredients]);

  const handleAddCustom = (e) => {
    e.preventDefault();
    const cleaned = customInput.trim();
    if (!cleaned) return;
    if (!selectedSet.has(cleaned.toLowerCase())) {
      toggleIngredient(cleaned);
    }
    setCustomInput('');
  };

  const handleSelectHostelStaples = () => {
    const merged = [...selectedIngredients];
    const existing = new Set(merged.map((i) => i.toLowerCase()));
    for (const staple of HOSTEL_STAPLES) {
      if (!existing.has(staple.toLowerCase())) {
        merged.push(staple);
        existing.add(staple.toLowerCase());
      }
    }
    setIngredientsList(merged);
  };

  const computedRecipes = useMemo(() => {
    return RECIPES.filter((recipe) => {
      if (timeFilter === '15' && recipe.cookTimeMins > 15) return false;
      if (timeFilter === '30' && recipe.cookTimeMins > 30) return false;
      if (dietFilter !== 'All' && recipe.dietaryTag !== dietFilter) return false;
      return true;
    })
      .map((recipe) => {
        const matched = recipe.ingredients.filter((ing) => selectedSet.has(ing.toLowerCase()));
        const missing = recipe.ingredients.filter((ing) => !selectedSet.has(ing.toLowerCase()));
        const matchPct = Math.round((matched.length / recipe.ingredients.length) * 100);
        return {
          ...recipe,
          matched,
          missing,
          matchPct,
        };
      })
      .sort((a, b) => b.matchPct - a.matchPct || a.cookTimeMins - b.cookTimeMins);
  }, [selectedSet, timeFilter, dietFilter]);

  const handleInventAiMeal = async () => {
    if (selectedIngredients.length === 0) {
      notify('error', 'Select at least one pantry ingredient first.');
      return;
    }
    setAiLoading(true);
    try {
      const res = await fetch('/api/items?action=ai-chef', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ selectedIngredients }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status}).`);
      }
      setAiRecipe({
        ...data.recipe,
        matchedIngredients: [...selectedIngredients],
      });
      notify(
        'success',
        data.recipe?.source === 'groq'
          ? `AI Chef invented "${data.recipe.title}".`
          : `Generated zero-waste recipe "${data.recipe?.title}".`
      );
    } catch (err) {
      notify('error', err.message || 'AI Chef request failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveAiMeal = async () => {
    if (!aiRecipe) return;
    setSavingAi(true);
    try {
      const res = await fetch('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'meal_plan',
          recipe_title: aiRecipe.title,
          matched_ingredients: aiRecipe.matchedIngredients || selectedIngredients,
          missing_ingredients: [],
          cook_time_mins: aiRecipe.cookTimeMins,
          dietary_tag: aiRecipe.dietaryTag,
          day_of_week: aiDay,
          estimated_savings_inr: aiRecipe.estimatedSavingsInr,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Could not save AI meal (${res.status}).`);
      }
      await refreshData();
      notify('success', `Saved "${aiRecipe.title}" to ${aiDay}.`);
    } catch (err) {
      notify('error', err.message || 'Database request failed.');
    } finally {
      setSavingAi(false);
    }
  };

  const handleAddToWeeklyPlan = async (recipe) => {
    const chosenDay = daySelections[recipe.id] || 'Monday';
    setBusyRecipeId(recipe.id);
    try {
      const res = await fetch('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'meal_plan',
          recipe_title: recipe.title,
          matched_ingredients: recipe.matched,
          missing_ingredients: recipe.missing,
          cook_time_mins: recipe.cookTimeMins,
          dietary_tag: recipe.dietaryTag,
          day_of_week: chosenDay,
          estimated_savings_inr: recipe.estimatedSavingsInr,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Could not save meal plan (${res.status}).`);
      }
      await refreshData();
      notify('success', `Added "${recipe.title}" to ${chosenDay}.`);
    } catch (err) {
      notify('error', err.message || 'Database request failed.');
    } finally {
      setBusyRecipeId(null);
    }
  };

  const handleSendMissingToList = async (recipe) => {
    if (recipe.missing.length === 0) {
      notify('success', `You already have every ingredient for "${recipe.title}".`);
      return;
    }
    setBusyRecipeId(recipe.id);
    try {
      const res = await fetch('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'shopping_items',
          items: recipe.missing.map((ing) => ({
            ingredient_name: ing,
            recipe_source: recipe.title,
          })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Could not add missing groceries (${res.status}).`);
      }
      await refreshData();
      const addedCount = data.added?.length ?? 0;
      const skippedCount = data.skipped ?? 0;
      notify(
        'success',
        addedCount > 0
          ? `Added ${addedCount} missing item${addedCount > 1 ? 's' : ''} to Shopping List.`
          : `All ${skippedCount} missing items are already on your Shopping List.`
      );
    } catch (err) {
      notify('error', err.message || 'Database request failed.');
    } finally {
      setBusyRecipeId(null);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      <FadeInUp className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#e0e0e0] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#146ef5]">
            Pantry &amp; Recipe Finder
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#080808] mt-1">
            Match your shelf to real meals
          </h1>
        </div>
        <div className="text-sm text-[#080808]/65 tabular-nums">
          <span className="font-semibold text-[#080808]">{selectedIngredients.length}</span>{' '}
          pantry items active &middot;{' '}
          <span className="font-semibold text-[#080808]">{computedRecipes.length}</span> recipes
          shown
        </div>
      </FadeInUp>

      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Action Zone (35% on desktop / top on mobile) */}
        <aside className="w-full lg:w-[35%] lg:sticky lg:top-24 bg-[#fafafa] border border-[#e0e0e0] rounded-[8px] p-6 space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[#080808]">
                Available Ingredients
              </h2>
              {selectedIngredients.length > 0 && (
                <button
                  type="button"
                  onClick={() => setIngredientsList([])}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#d92d20] hover:underline min-h-[44px] px-2"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Clear</span>
                </button>
              )}
            </div>

            <button
              type="button"
              disabled={aiLoading}
              onClick={handleInventAiMeal}
              className="w-full inline-flex items-center justify-center gap-2 px-6 h-[48px] rounded-[4px] bg-[#146ef5] hover:bg-[#2f7bf6] disabled:opacity-60 text-white text-sm font-medium transition-colors"
            >
              {aiLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
              ) : (
                <Wand2 className="w-4 h-4" strokeWidth={1.75} />
              )}
              <span>{aiLoading ? 'Inventing Recipe...' : 'Invent Zero-Waste Meal with AI'}</span>
            </button>

            <button
              type="button"
              onClick={handleSelectHostelStaples}
              className="w-full inline-flex items-center justify-center gap-2 px-6 h-[48px] rounded-[4px] border border-[#e0e0e0] bg-white hover:bg-[#f3f3f3] text-[#080808] text-sm font-medium transition-colors"
            >
              <Sparkles className="w-4 h-4 text-[#146ef5]" strokeWidth={1.75} />
              <span>Select Hostel Staples</span>
            </button>

            <div className="flex flex-wrap gap-2 pt-1">
              {allChipOptions.map((item) => {
                const active = selectedSet.has(item.toLowerCase());
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleIngredient(item)}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors min-h-[44px] ${
                      active
                        ? 'bg-[#080808] text-white border-[#080808]'
                        : 'bg-white text-[#080808] border-[#e0e0e0] hover:border-[#080808]/40'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5" strokeWidth={2} />}
                    <span>{item}</span>
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleAddCustom} className="flex gap-2 pt-2">
              <input
                type="text"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder="Add custom item (e.g. Coriander)"
                aria-label="Add custom pantry ingredient"
                className="flex-1 min-w-0 px-3.5 h-[48px] rounded-[4px] border border-[#e0e0e0] bg-white text-sm text-[#080808] placeholder:text-[#080808]/40 focus:outline-none focus:border-[#146ef5]"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 px-4 h-[48px] rounded-[4px] border border-[#e0e0e0] bg-white hover:bg-[#f3f3f3] text-sm font-medium text-[#080808]"
              >
                <Plus className="w-4 h-4" strokeWidth={1.75} />
                <span>Add</span>
              </button>
            </form>
          </div>

          <div className="border-t border-[#e0e0e0] pt-6 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#080808]/60">
              Cooking Time
            </h3>
            <div className="flex flex-wrap gap-2">
              {TIME_FILTERS.map((tf) => {
                const active = timeFilter === tf.id;
                return (
                  <button
                    key={tf.id}
                    type="button"
                    onClick={() => setTimeFilter(tf.id)}
                    className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors min-h-[44px] ${
                      active
                        ? 'bg-[#080808] text-white border-[#080808]'
                        : 'bg-white text-[#080808] border-[#e0e0e0] hover:bg-[#f3f3f3]'
                    }`}
                  >
                    {tf.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-[#e0e0e0] pt-6 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#080808]/60">
              Dietary Preference
            </h3>
            <div className="flex flex-wrap gap-2">
              {DIET_FILTERS.map((df) => {
                const active = dietFilter === df;
                return (
                  <button
                    key={df}
                    type="button"
                    onClick={() => setDietFilter(df)}
                    className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors min-h-[44px] ${
                      active
                        ? 'bg-[#080808] text-white border-[#080808]'
                        : 'bg-white text-[#080808] border-[#e0e0e0] hover:bg-[#f3f3f3]'
                    }`}
                  >
                    {df}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Live Data Zone (65% on desktop / bottom on mobile) */}
        <section className="w-full lg:w-[65%] space-y-6">
          {aiRecipe && (
            <FadeInUp>
              <div className="bg-white border border-[#146ef5] rounded-[8px] p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold bg-[#146ef5]/10 text-[#146ef5] border border-[#146ef5]/25">
                        <Wand2 className="w-3 h-3" strokeWidth={1.75} />
                        AI Zero-Waste Chef
                      </span>
                      <span className="rounded-full px-3 py-1 text-xs font-semibold bg-emerald-500/10 text-emerald-700 border border-emerald-500/25">
                        100% Pantry Match
                      </span>
                    </div>
                    <h2 className="font-display text-xl font-bold text-[#080808]">
                      {aiRecipe.title}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-[#080808]/75 tabular-nums shrink-0">
                    <span className="inline-flex items-center gap-1 rounded-full px-3 py-1 bg-[#fafafa] border border-[#e0e0e0] font-semibold">
                      <Clock className="w-3.5 h-3.5 text-[#146ef5]" strokeWidth={1.75} />
                      {aiRecipe.cookTimeMins} mins
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full px-3 py-1 bg-[#fafafa] border border-[#e0e0e0] font-semibold">
                      Saves ₹{aiRecipe.estimatedSavingsInr}
                    </span>
                  </div>
                </div>

                <p className="text-sm text-[#080808]/75 leading-relaxed">{aiRecipe.steps}</p>

                <div className="rounded-[8px] bg-[#fafafa] border border-[#e0e0e0] px-4 py-3 flex items-start gap-2.5 text-xs text-[#080808]/80">
                  <Leaf className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" strokeWidth={1.75} />
                  <span>
                    <strong className="font-semibold text-[#080808]">Zero-Waste Tip:</strong>{' '}
                    {aiRecipe.zeroWasteTip}
                  </span>
                </div>

                <div className="pt-3 border-t border-[#e0e0e0] flex flex-col sm:flex-row sm:items-center gap-3">
                  <select
                    aria-label="Select day for AI recipe"
                    value={aiDay}
                    onChange={(e) => setAiDay(e.target.value)}
                    className="px-3.5 h-[48px] rounded-[4px] border border-[#e0e0e0] bg-white text-xs font-semibold text-[#080808] focus:outline-none focus:border-[#146ef5]"
                  >
                    {DAYS_OF_WEEK.map((day) => (
                      <option key={day} value={day}>
                        {day}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={savingAi}
                    onClick={handleSaveAiMeal}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-6 h-[48px] rounded-[4px] bg-[#146ef5] hover:bg-[#2f7bf6] disabled:opacity-50 text-white text-sm font-medium transition-colors"
                  >
                    <CalendarPlus className="w-4 h-4" strokeWidth={1.75} />
                    <span>{savingAi ? 'Saving...' : 'Save AI Meal to Weekly Plan'}</span>
                  </button>
                </div>
              </div>
            </FadeInUp>
          )}

          {computedRecipes.length === 0 ? (
            <div className="bg-[#fafafa] border border-[#e0e0e0] rounded-[8px] p-12 text-center space-y-2">
              <ChefHat className="w-8 h-8 mx-auto text-[#080808]/40" strokeWidth={1.75} />
              <p className="font-display text-base font-bold text-[#080808]">
                No recipes match those filters
              </p>
              <p className="text-sm text-[#080808]/60">
                Try switching cooking time to All or relaxing the dietary filter.
              </p>
            </div>
          ) : (
            <StaggerList className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {computedRecipes.map((recipe) => {
                const isBusy = busyRecipeId === recipe.id;
                const matchBadgeClass =
                  recipe.matchPct >= 75
                    ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25'
                    : recipe.matchPct >= 40
                      ? 'bg-amber-500/10 text-amber-700 border-amber-500/25'
                      : 'bg-rose-500/10 text-[#d92d20] border-rose-500/25';

                return (
                  <StaggerItem key={recipe.id}>
                    <InteractiveCard className="p-6 h-full flex flex-col justify-between gap-5">
                      <div className="space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#080808]/50">
                              {recipe.dietaryTag}
                            </span>
                            <h3 className="font-display text-lg font-bold text-[#080808] leading-snug mt-0.5">
                              {recipe.title}
                            </h3>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold border tabular-nums ${matchBadgeClass}`}
                          >
                            {recipe.matchPct}% Match
                          </span>
                        </div>

                        <p className="text-xs sm:text-sm text-[#080808]/65 leading-relaxed">
                          {recipe.steps}
                        </p>

                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#080808]/75 tabular-nums">
                          <span className="inline-flex items-center gap-1 rounded-full px-3 py-1 bg-[#fafafa] border border-[#e0e0e0] font-medium">
                            <Clock className="w-3.5 h-3.5 text-[#146ef5]" strokeWidth={1.75} />
                            {recipe.cookTimeMins} mins
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full px-3 py-1 bg-[#fafafa] border border-[#e0e0e0] font-medium">
                            Saves ₹{recipe.estimatedSavingsInr}
                          </span>
                        </div>

                        {/* Matched vs Missing */}
                        <div className="space-y-2.5 pt-1">
                          {recipe.matched.length > 0 && (
                            <div className="space-y-1.5">
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                                Matched ({recipe.matched.length})
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {recipe.matched.map((ing) => (
                                  <span
                                    key={ing}
                                    className="rounded-full px-2.5 py-0.5 text-xs font-semibold bg-emerald-500/10 text-emerald-700 border border-emerald-500/25"
                                  >
                                    {ing}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {recipe.missing.length > 0 && (
                            <div className="space-y-1.5">
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#d92d20]">
                                Missing ({recipe.missing.length})
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {recipe.missing.map((ing) => (
                                  <span
                                    key={ing}
                                    className="rounded-full px-2.5 py-0.5 text-xs font-semibold bg-rose-500/10 text-[#d92d20] border border-rose-500/25"
                                  >
                                    {ing}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="pt-4 border-t border-[#e0e0e0] space-y-2.5">
                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Select day for ${recipe.title}`}
                            value={daySelections[recipe.id] || 'Monday'}
                            onChange={(e) =>
                              setDaySelections((prev) => ({
                                ...prev,
                                [recipe.id]: e.target.value,
                              }))
                            }
                            className="px-3 h-[48px] rounded-[4px] border border-[#e0e0e0] bg-white text-xs font-semibold text-[#080808] focus:outline-none focus:border-[#146ef5]"
                          >
                            {DAYS_OF_WEEK.map((day) => (
                              <option key={day} value={day}>
                                {day}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleAddToWeeklyPlan(recipe)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 h-[48px] rounded-[4px] bg-[#146ef5] hover:bg-[#2f7bf6] disabled:opacity-50 text-white text-xs sm:text-sm font-medium transition-colors"
                          >
                            <CalendarPlus className="w-4 h-4" strokeWidth={1.75} />
                            <span>Add to Weekly Plan</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          disabled={isBusy || recipe.missing.length === 0}
                          onClick={() => handleSendMissingToList(recipe)}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-4 h-[44px] rounded-[4px] border border-[#e0e0e0] bg-white hover:bg-[#fafafa] disabled:opacity-45 text-[#080808] text-xs font-semibold transition-colors"
                        >
                          <ShoppingCart className="w-4 h-4" strokeWidth={1.75} />
                          <span>
                            {recipe.missing.length === 0
                              ? 'All Ingredients In Pantry'
                              : `Send ${recipe.missing.length} Missing to Shopping List`}
                          </span>
                        </button>
                      </div>
                    </InteractiveCard>
                  </StaggerItem>
                );
              })}
            </StaggerList>
          )}
        </section>
      </div>
    </main>
  );
}
