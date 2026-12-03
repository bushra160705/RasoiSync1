import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  IndianRupee,
  ShoppingBasket,
  CalendarCheck,
  ShoppingCart,
  Flame,
  Leaf,
  Utensils,
  Sparkles,
  UtensilsCrossed,
  Soup,
  Sprout,
  Zap,
} from 'lucide-react';
import { usePantry } from '../context/PantryContext';
import { StaggerList, StaggerItem, InteractiveCard } from '../components/MotionPrimitives';

const WIPE_EASE = [0.65, 0, 0.35, 1];

const BLENDY_SLIDES = [
  {
    id: 'quick-hostel',
    tabLabel: 'Quick Hostel 15-Min',
    bgHex: '#B4D58A',
    pillBg: 'bg-[#EEF6E2]',
    badgeBg: 'bg-[#B4D58A]/25',
    displayTop: 'QUICK',
    displayBottom: '15 MIN',
    dishTitle: '15-Min Egg Fried Rice',
    dishTag: 'Hostel One-Pot',
    cookTime: '12 mins',
    calories: '420 kcal',
    protein: '22g protein',
    savings: '₹150 saved',
    HeroIcon: UtensilsCrossed,
    summary: 'Kettle-friendly fried rice tossed with scrambled eggs, garlic, and crisp capsicum.',
    floatingBadges: [
      { label: 'Rice', icon: Utensils, pos: 'md:top-6 md:left-6 lg:left-14', duration: 3.4, delay: 0 },
      { label: 'Eggs', icon: Flame, pos: 'md:top-10 md:right-8 lg:right-16', duration: 3.9, delay: 0.4 },
      { label: 'Garlic', icon: Sparkles, pos: 'md:bottom-20 md:left-8 lg:left-16', duration: 4.2, delay: 0.7 },
      { label: 'Capsicum', icon: Leaf, pos: 'md:bottom-24 md:right-6 lg:right-14', duration: 3.6, delay: 0.2 },
    ],
  },
  {
    id: 'high-protein',
    tabLabel: 'High-Protein Bowls',
    bgHex: '#F3DA8A',
    pillBg: 'bg-[#FDF6DE]',
    badgeBg: 'bg-[#F3DA8A]/35',
    displayTop: 'PROTEIN',
    displayBottom: '',
    dishTitle: 'Paneer Bhurji Protein Wrap',
    dishTag: 'High-Protein',
    cookTime: '15 mins',
    calories: '490 kcal',
    protein: '31g protein',
    savings: '₹185 saved',
    HeroIcon: Flame,
    summary: 'Spiced crumbled paneer folded with onion, tomato, and capsicum in toasted bread.',
    floatingBadges: [
      { label: 'Paneer', icon: Flame, pos: 'md:top-8 md:left-8 lg:left-14', duration: 3.5, delay: 0.1 },
      { label: 'Spinach', icon: Leaf, pos: 'md:top-6 md:right-6 lg:right-14', duration: 4.1, delay: 0.5 },
      { label: 'Tomato', icon: Sparkles, pos: 'md:bottom-24 md:left-6 lg:left-14', duration: 3.8, delay: 0.3 },
      { label: 'Curd', icon: Utensils, pos: 'md:bottom-20 md:right-10 lg:right-16', duration: 4.3, delay: 0.8 },
    ],
  },
  {
    id: 'zero-waste',
    tabLabel: 'Zero-Waste Leftovers',
    bgHex: '#C2B0DC',
    pillBg: 'bg-[#F1ECF8]',
    badgeBg: 'bg-[#C2B0DC]/30',
    displayTop: 'RESCUE',
    displayBottom: '',
    dishTitle: 'Zero-Waste Veg Pulao',
    dishTag: 'Pure Veg',
    cookTime: '25 mins',
    calories: '380 kcal',
    protein: '12g protein',
    savings: '₹170 saved',
    HeroIcon: Sprout,
    summary: 'Turn yesterday’s rice and spare potatoes into an aromatic one-pot weekday meal.',
    floatingBadges: [
      { label: 'Potato', icon: Leaf, pos: 'md:top-6 md:left-10 lg:left-16', duration: 3.6, delay: 0.2 },
      { label: 'Rice', icon: Utensils, pos: 'md:top-12 md:right-6 lg:right-14', duration: 4.0, delay: 0.6 },
      { label: 'Capsicum', icon: Sparkles, pos: 'md:bottom-20 md:left-6 lg:left-14', duration: 3.5, delay: 0.1 },
      { label: 'Onion', icon: Flame, pos: 'md:bottom-24 md:right-8 lg:right-16', duration: 4.4, delay: 0.7 },
    ],
  },
  {
    id: 'one-pot',
    tabLabel: 'One-Pot Comfort',
    bgHex: '#F2AFC0',
    pillBg: 'bg-[#FCEBF0]',
    badgeBg: 'bg-[#F2AFC0]/30',
    displayTop: 'ONE-POT',
    displayBottom: '',
    dishTitle: 'One-Pot Dal Khichdi',
    dishTag: 'Hostel One-Pot',
    cookTime: '25 mins',
    calories: '410 kcal',
    protein: '18g protein',
    savings: '₹165 saved',
    HeroIcon: Soup,
    summary: 'Warming yellow dal and rice simmered with garlic and tomato for minimal cleanup.',
    floatingBadges: [
      { label: 'Dal', icon: Flame, pos: 'md:top-8 md:left-6 lg:left-14', duration: 3.7, delay: 0.1 },
      { label: 'Rice', icon: Utensils, pos: 'md:top-6 md:right-10 lg:right-16', duration: 4.2, delay: 0.5 },
      { label: 'Garlic', icon: Sparkles, pos: 'md:bottom-24 md:left-10 lg:left-16', duration: 3.5, delay: 0.3 },
      { label: 'Curd', icon: Leaf, pos: 'md:bottom-20 md:right-6 lg:right-14', duration: 4.1, delay: 0.8 },
    ],
  },
];

export default function Home() {
  const { selectedIngredients, mealPlans, shoppingList } = usePantry();

  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [autoplayPaused, setAutoplayPaused] = useState(false);
  const touchStartX = useRef(null);

  const safeMealPlans = Array.isArray(mealPlans) ? mealPlans : [];
  const safeShoppingList = Array.isArray(shoppingList) ? shoppingList : [];

  const goToSlide = useCallback((nextIndex, dir = 1) => {
    setDirection(dir);
    setActiveIndex((nextIndex + BLENDY_SLIDES.length) % BLENDY_SLIDES.length);
  }, []);

  const handleUserSelect = useCallback(
    (nextIndex, dir) => {
      setAutoplayPaused(true);
      goToSlide(nextIndex, dir);
    },
    [goToSlide]
  );

  useEffect(() => {
    if (autoplayPaused) return undefined;
    const timer = setInterval(() => {
      goToSlide(activeIndex + 1, 1);
    }, 5500);
    return () => clearInterval(timer);
  }, [activeIndex, autoplayPaused, goToSlide]);

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleUserSelect(activeIndex + 1, 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handleUserSelect(activeIndex - 1, -1);
    }
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.changedTouches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = touchStartX.current - endX;
    if (Math.abs(delta) > 40) {
      if (delta > 0) {
        handleUserSelect(activeIndex + 1, 1);
      } else {
        handleUserSelect(activeIndex - 1, -1);
      }
    }
    touchStartX.current = null;
  };

  const currentSlide = BLENDY_SLIDES[activeIndex];
  const HeroIcon = currentSlide.HeroIcon;
  const pendingGroceries = safeShoppingList.filter((item) => !item?.bought).length;
  const totalSavings = safeMealPlans.reduce(
    (sum, item) => sum + (Number(item?.estimated_savings_inr) || 0),
    0
  );

  const kpis = [
    {
      label: 'Pantry Items Selected',
      value: selectedIngredients.length,
      icon: ShoppingBasket,
      note: 'Ready for recipe matching',
    },
    {
      label: 'Weekly Meals Planned',
      value: safeMealPlans.length,
      icon: CalendarCheck,
      note: 'Synced to Mon–Sun schedule',
    },
    {
      label: 'Missing Groceries',
      value: pendingGroceries,
      icon: ShoppingCart,
      note: 'Pending on shopping list',
    },
    {
      label: 'Est. Savings',
      value: `₹${totalSavings.toLocaleString('en-IN')}`,
      icon: IndianRupee,
      note: 'Saved vs. daily takeout',
    },
  ];

  return (
    <main className="bg-white text-[#080808]">
      {/* Full-Bleed Blendy Pastel Panel-Wipe Hero Showcase */}
      <section
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        aria-label="4-Mode Culinary Showcase"
        className="relative w-full overflow-hidden border-b border-[#e0e0e0] outline-none focus-visible:ring-2 focus-visible:ring-[#146ef5]"
      >
        {/* Top Mode Tabs Bar with Sliding Underline */}
        <div className="relative z-20 bg-white border-b border-[#e0e0e0]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-1 sm:gap-3 overflow-x-auto no-scrollbar py-1">
              {BLENDY_SLIDES.map((slide, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => handleUserSelect(idx, idx > activeIndex ? 1 : -1)}
                    className={`relative px-3 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors min-h-[44px] ${
                      isActive ? 'text-[#080808]' : 'text-[#080808]/55 hover:text-[#080808]'
                    }`}
                  >
                    <span>{slide.tabLabel}</span>
                    {isActive && (
                      <motion.span
                        layoutId="blendy-tab-underline"
                        transition={{ duration: 0.35, ease: WIPE_EASE }}
                        className="absolute left-2 right-2 bottom-0 h-[2px] bg-[#146ef5]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <span className="hidden sm:inline-block text-xs font-semibold text-[#080808]/50 tabular-nums shrink-0">
              0{activeIndex + 1} / 0{BLENDY_SLIDES.length}
            </span>
          </div>
        </div>

        {/* Full-Bleed Pastel Wipe Stage */}
        <div className="relative min-h-[560px] sm:min-h-[600px] lg:min-h-[640px] w-full overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={currentSlide.id}
              style={{ backgroundColor: currentSlide.bgHex }}
              initial={{
                clipPath: direction >= 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)',
              }}
              animate={{
                clipPath: 'inset(0 0% 0 0%)',
              }}
              exit={{
                clipPath: direction >= 0 ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)',
              }}
              transition={{ duration: 0.58, ease: WIPE_EASE }}
              className="relative min-h-[560px] sm:min-h-[600px] lg:min-h-[640px] w-full flex flex-col justify-between px-4 sm:px-6 lg:px-8 py-8 sm:py-10"
            >
              {/* Giant White Background Display Typography */}
              <div
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-0 flex flex-col items-center justify-center overflow-hidden px-4 text-center"
              >
                <span className="font-display font-extrabold uppercase tracking-tight text-white/90 leading-[0.88] text-[20vw] sm:text-[16vw] lg:text-[13rem]">
                  {currentSlide.displayTop}
                </span>
                {currentSlide.displayBottom && (
                  <span className="font-display font-extrabold uppercase tracking-tight text-white/90 leading-[0.88] text-[15vw] sm:text-[12vw] lg:text-[9.5rem]">
                    {currentSlide.displayBottom}
                  </span>
                )}
              </div>

              {/* Center Stage: Floating Pastel Ingredient Badges + Editorial Focal Card */}
              <div className="relative z-10 max-w-5xl w-full mx-auto flex-1 flex flex-col items-center justify-center py-6">
                {currentSlide.floatingBadges.map((badge) => {
                  const Icon = badge.icon;
                  return (
                    <motion.div
                      key={badge.label}
                      animate={{ y: [-6, 6, -6] }}
                      transition={{
                        duration: badge.duration,
                        delay: badge.delay,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                      className={`hidden md:inline-flex items-center gap-2 px-4 py-2 rounded-full ${currentSlide.pillBg} border border-[#e0e0e0] text-xs font-semibold text-[#080808] absolute ${badge.pos}`}
                    >
                      <Icon className="w-3.5 h-3.5 text-[#146ef5]" strokeWidth={1.75} />
                      <span>{badge.label}</span>
                    </motion.div>
                  );
                })}

                {/* Centered Editorial Recipe Showcase Card */}
                <motion.div
                  initial={{ opacity: 0, y: 18, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.45, delay: 0.12, ease: WIPE_EASE }}
                  className="w-full max-w-md bg-white border border-[#e0e0e0] rounded-[8px] p-6 sm:p-7 space-y-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full px-3 py-1 text-xs font-semibold bg-[#fafafa] border border-[#e0e0e0] text-[#080808]">
                      {currentSlide.dishTag}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold bg-amber-500/10 text-amber-700 border border-amber-500/25 tabular-nums">
                      <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                      {currentSlide.cookTime}
                    </span>
                  </div>

                  {/* Circular Culinary Visual Badge + Title */}
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-16 h-16 rounded-full ${currentSlide.badgeBg} border border-[#e0e0e0] flex items-center justify-center shrink-0`}
                    >
                      <div className="w-11 h-11 rounded-full bg-white border border-[#e0e0e0] flex items-center justify-center text-[#080808]">
                        <HeroIcon className="w-5 h-5" strokeWidth={1.75} />
                      </div>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#080808]/50">
                        Featured Recipe
                      </p>
                      <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#080808] leading-tight">
                        {currentSlide.dishTitle}
                      </h1>
                    </div>
                  </div>

                  <p className="text-sm text-[#080808]/70 leading-relaxed">
                    {currentSlide.summary}
                  </p>

                  {/* Calorie & Protein Stats */}
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="rounded-[4px] bg-[#fafafa] border border-[#e0e0e0] px-3 py-2">
                      <p className="text-[11px] font-medium text-[#080808]/55">Energy</p>
                      <p className="text-sm font-bold text-[#080808] tabular-nums">
                        {currentSlide.calories}
                      </p>
                    </div>
                    <div className="rounded-[4px] bg-[#fafafa] border border-[#e0e0e0] px-3 py-2">
                      <p className="text-[11px] font-medium text-[#080808]/55">Macros</p>
                      <p className="text-sm font-bold text-[#080808] tabular-nums inline-flex items-center gap-1">
                        <Zap className="w-3.5 h-3.5 text-[#146ef5]" strokeWidth={1.75} />
                        {currentSlide.protein}
                      </p>
                    </div>
                  </div>

                  {/* Mobile-only compact pastel ingredient pills */}
                  <div className="flex md:hidden flex-wrap gap-1.5">
                    {currentSlide.floatingBadges.map((badge) => (
                      <span
                        key={badge.label}
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${currentSlide.pillBg} text-[#080808] border border-[#e0e0e0]`}
                      >
                        {badge.label}
                      </span>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-[#e0e0e0] flex items-center justify-between text-xs font-semibold">
                    <span className="inline-flex items-center gap-1 text-emerald-700 tabular-nums">
                      <IndianRupee className="w-3.5 h-3.5" strokeWidth={1.75} />
                      {currentSlide.savings}
                    </span>
                    <span className="text-[#080808]/55">Pantry-first recipe</span>
                  </div>
                </motion.div>
              </div>

              {/* Bottom Controls: Left/Right Circular Arrows & Center Primary CTA */}
              <div className="relative z-10 max-w-7xl w-full mx-auto flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handleUserSelect(activeIndex - 1, -1)}
                  aria-label="Previous culinary mode"
                  className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-white border border-[#e0e0e0] hover:border-[#080808] text-[#080808] transition-colors shrink-0"
                >
                  <ChevronLeft className="w-5 h-5" strokeWidth={1.75} />
                </button>

                <Link
                  to="/workspace"
                  className="inline-flex items-center justify-center gap-2 px-6 h-[48px] rounded-[4px] bg-[#146ef5] hover:bg-[#2f7bf6] text-white text-xs sm:text-sm font-medium tracking-wide uppercase transition-colors"
                >
                  <span>OPEN PANTRY WORKSPACE</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </Link>

                <button
                  type="button"
                  onClick={() => handleUserSelect(activeIndex + 1, 1)}
                  aria-label="Next culinary mode"
                  className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-white border border-[#e0e0e0] hover:border-[#080808] text-[#080808] transition-colors shrink-0"
                >
                  <ChevronRight className="w-5 h-5" strokeWidth={1.75} />
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* Crisp White Webflow Modern KPI Metric Strip */}
      <section
        aria-label="Kitchen Metrics"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#146ef5]">
              Live Kitchen Snapshot
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#080808]">
              Cook what is on your shelf. Skip unnecessary groceries.
            </h2>
          </div>
          <Link
            to="/analytics"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#146ef5] hover:text-[#2f7bf6] min-h-[44px]"
          >
            <span>Open Planner &amp; Insights</span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
          </Link>
        </div>

        <StaggerList className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {kpis.map(({ label, value, icon: Icon, note }) => (
            <StaggerItem key={label}>
              <InteractiveCard className="p-6 h-full flex flex-col justify-between gap-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#080808]/60">
                    {label}
                  </span>
                  <span className="w-9 h-9 rounded-[4px] bg-[#fafafa] border border-[#e0e0e0] flex items-center justify-center text-[#146ef5]">
                    <Icon className="w-4 h-4" strokeWidth={1.75} />
                  </span>
                </div>
                <div>
                  <p className="font-display text-3xl font-extrabold tracking-tight text-[#080808] tabular-nums">
                    {value}
                  </p>
                  <p className="text-xs text-[#080808]/55 mt-1.5">{note}</p>
                </div>
              </InteractiveCard>
            </StaggerItem>
          ))}
        </StaggerList>
      </section>
    </main>
  );
}
