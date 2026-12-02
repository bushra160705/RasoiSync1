import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  UtensilsCrossed,
  Home,
  SlidersHorizontal,
  BookOpen,
  BarChart3,
  Menu,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: Home },
  { to: '/workspace', label: 'Pantry Finder', icon: SlidersHorizontal },
  { to: '/recipes', label: 'Recipes', icon: BookOpen },
  { to: '/analytics', label: 'Planner & Insights', icon: BarChart3 },
];

export default function Navbar() {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 backdrop-blur-md border-b border-[#e0e0e0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link
          to="/"
          className="flex items-center gap-2.5 text-[#080808] font-display font-bold text-lg tracking-tight min-h-[44px]"
          onClick={() => setDrawerOpen(false)}
        >
          <span className="w-9 h-9 rounded-[4px] bg-[#146ef5] text-white flex items-center justify-center">
            <UtensilsCrossed className="w-4 h-4" strokeWidth={1.75} />
          </span>
          <span>RasoiSync</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `inline-flex items-center gap-2 px-3.5 py-2 rounded-[4px] text-sm font-medium transition-colors min-h-[44px] ${
                  isActive
                    ? 'bg-[#f3f3f3] text-[#080808]'
                    : 'text-[#080808]/65 hover:text-[#080808] hover:bg-[#fafafa]'
                }`
              }
            >
              <Icon className="w-4 h-4" strokeWidth={1.75} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="hidden md:flex items-center">
          <Link
            to="/workspace"
            className="inline-flex items-center justify-center px-5 h-[44px] rounded-[4px] bg-[#146ef5] hover:bg-[#2f7bf6] text-white text-sm font-medium transition-colors"
          >
            Find Meals
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setDrawerOpen((prev) => !prev)}
          className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-[4px] border border-[#e0e0e0] bg-white text-[#080808] hover:bg-[#fafafa] transition-colors"
          aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={drawerOpen}
        >
          {drawerOpen ? (
            <X className="w-5 h-5" strokeWidth={1.75} />
          ) : (
            <Menu className="w-5 h-5" strokeWidth={1.75} />
          )}
        </button>
      </div>

      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="md:hidden overflow-hidden border-t border-[#e0e0e0] bg-white"
          >
            <nav className="px-4 py-4 flex flex-col gap-1.5" aria-label="Mobile navigation">
              {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  onClick={() => setDrawerOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-3 rounded-[4px] text-sm font-medium min-h-[44px] transition-colors ${
                      isActive
                        ? 'bg-[#f3f3f3] text-[#080808]'
                        : 'text-[#080808]/75 hover:bg-[#fafafa]'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" strokeWidth={1.75} />
                  <span>{label}</span>
                </NavLink>
              ))}
              <Link
                to="/workspace"
                onClick={() => setDrawerOpen(false)}
                className="mt-2 flex items-center justify-center px-6 h-[48px] rounded-[4px] bg-[#146ef5] hover:bg-[#2f7bf6] text-white text-sm font-medium"
              >
                Open Pantry Workspace
              </Link>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
