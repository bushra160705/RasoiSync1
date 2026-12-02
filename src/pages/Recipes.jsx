import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Search, Clock, IndianRupee, ArrowRight, CheckCircle2 } from 'lucide-react';
import { RECIPES, SHOWCASE_MODES } from '../data/recipes';
import { usePantry } from '../context/PantryContext';
import { FadeInUp, StaggerList, StaggerItem, InteractiveCard } from '../components/MotionPrimitives';

export default function Recipes() {
  const { selectedIngredients } = usePantry();
  const [query, setQuery] = useState('');
  const [selectedMode, setSelectedMode] = useState('All');

  const selectedSet = useMemo(
    () => new Set(selectedIngredients.map((i) => i.toLowerCase())),
    [selectedIngredients]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return RECIPES.filter((r) => {
      if (selectedMode !== 'All' && r.mode !== selectedMode) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.ingredients.some((ing) => ing.toLowerCase().includes(q)) ||
        r.dietaryTag.toLowerCase().includes(q)
      );
    });
  }, [query, selectedMode]);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      <FadeInUp className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#e0e0e0] pb-6">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#146ef5]">
            Recipe Directory
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#080808]">
            {RECIPES.length} Hostel &amp; Weekday Recipes
          </h1>
        </div>

        <div className="w-full md:w-80 relative">
          <Search
            className="w-4 h-4 text-[#080808]/45 absolute left-3.5 top-1/2 -translate-y-1/2"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search recipe or ingredient..."
            aria-label="Search recipes"
            className="w-full pl-10 pr-3.5 h-[48px] rounded-[4px] border border-[#e0e0e0] bg-white text-sm text-[#080808] placeholder:text-[#080808]/45 focus:outline-none focus:border-[#146ef5]"
          />
        </div>
      </FadeInUp>

      <div className="flex flex-wrap gap-2">
        {['All', ...SHOWCASE_MODES.map((m) => m.title)].map((mode) => {
          const active = selectedMode === mode;
          return (
            <button
              key={mode}
              type="button"
              onClick={() => setSelectedMode(mode)}
              className={`px-4 py-2 rounded-full text-xs font-semibold border transition-colors min-h-[44px] ${
                active
                  ? 'bg-[#080808] text-white border-[#080808]'
                  : 'bg-white text-[#080808] border-[#e0e0e0] hover:bg-[#fafafa]'
              }`}
            >
              {mode}
            </button>
          );
        })}
      </div>

      <StaggerList className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((recipe) => {
          const inPantryCount = recipe.ingredients.filter((ing) =>
            selectedSet.has(ing.toLowerCase())
          ).length;

          return (
            <StaggerItem key={recipe.id}>
              <InteractiveCard className="p-6 h-full flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-full px-3 py-1 text-[11px] font-semibold bg-[#fafafa] border border-[#e0e0e0] text-[#080808]/75">
                      {recipe.mode}
                    </span>
                    <span className="rounded-full px-3 py-1 text-[11px] font-semibold bg-amber-500/10 text-amber-700 border border-amber-500/25 tabular-nums inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" strokeWidth={1.75} />
                      {recipe.cookTimeMins}m
                    </span>
                  </div>

                  <h2 className="font-display text-lg font-bold text-[#080808]">{recipe.title}</h2>
                  <p className="text-xs sm:text-sm text-[#080808]/65 leading-relaxed">
                    {recipe.steps}
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {recipe.ingredients.map((ing) => {
                      const hasIt = selectedSet.has(ing.toLowerCase());
                      return (
                        <span
                          key={ing}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold border ${
                            hasIt
                              ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25'
                              : 'bg-[#fafafa] text-[#080808]/75 border-[#e0e0e0]'
                          }`}
                        >
                          {hasIt && <CheckCircle2 className="w-3 h-3" strokeWidth={1.75} />}
                          {ing}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#e0e0e0] flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#080808]/75 tabular-nums">
                    <IndianRupee className="w-3.5 h-3.5 text-emerald-700" strokeWidth={1.75} />
                    Saves ₹{recipe.estimatedSavingsInr}
                    {selectedIngredients.length > 0 && (
                      <span className="text-[#080808]/45 ml-1">
                        ({inPantryCount}/{recipe.ingredients.length} ready)
                      </span>
                    )}
                  </span>
                  <Link
                    to="/workspace"
                    className="inline-flex items-center gap-1 font-semibold text-[#146ef5] hover:text-[#2f7bf6] min-h-[44px]"
                  >
                    <span>Plan</span>
                    <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </Link>
                </div>
              </InteractiveCard>
            </StaggerItem>
          );
        })}
      </StaggerList>
    </main>
  );
}
