# UI, Visual Depth & Motion System (RasoiSync Two-Tier System)

## 1. Two-Tier Design Architecture
RasoiSync pairs a **Blendy Pastel Panel-Wipe Hero Showcase** on `/` with a **Webflow Modern SaaS App UI** across all interior pages and below-the-fold sections.

### Tier 1: Blendy Pastel Panel-Wipe Hero (`Home.jsx`)
- **4-Mode Full-Bleed Pastel Backdrops:**
  - Slide 1 (`Quick Hostel 15-Min`): Soft Mint Green `#B4D58A`, giant `Poppins` 800 background word `QUICK / 15 MIN` (`text-white/90`).
  - Slide 2 (`High-Protein Bowls`): Butter Yellow `#F3DA8A`, giant `Poppins` 800 background word `PROTEIN`.
  - Slide 3 (`Zero-Waste Leftovers`): Soft Lilac `#C2B0DC`, giant `Poppins` 800 background word `RESCUE`.
  - Slide 4 (`One-Pot Comfort`): Pastel Strawberry/Coral `#F2AFC0`, giant `Poppins` 800 background word `ONE-POT`.
- **Motion & Layering:**
  - Giant white display typography layered behind a crisp centered floating focal recipe card (`#ffffff`, `1px solid #e0e0e0`, `rounded-[8px]`).
  - 4–5 floating ingredient pill badges (`lucide-react` + `rounded-full`) with gentle asynchronous idle bobbing (`translateY(-6px)` to `+6px`).
  - Measured right-to-left panel wipe transition (`cubic-bezier(0.65, 0, 0.35, 1)`), sliding underline indicator beneath the 4 top mode tabs, bottom-left/right circular arrow controls, keyboard/touch swipe support, and centered `OPEN PANTRY WORKSPACE` CTA (`#146ef5`, `rounded-[4px]`, `h-[48px]`).

### Tier 2: Webflow Modern SaaS App UI (`Navbar`, `Workspace`, `Recipes`, `Analytics`, KPI Strip)
- **Palette:**
  - Canvas & Cards: `#ffffff`
  - Secondary Panels: `#fafafa` / `#f3f3f3`
  - Ink: `#080808`
  - Hairline Borders: `1px solid #e0e0e0`
  - Primary Action: `#146ef5` (`hover: #2f7bf6`) strictly for primary action buttons (`rounded-[4px]`, `h-[48px]`, `px-6`, white medium text)
  - Missing / Destructive State: `#d92d20`
- **Flat Architectural Depth:** No heavy drop shadows or dark gradients. Rely on generous whitespace (`24px–48px` spacing), `1px solid #e0e0e0` borders, sharp `4px` corners on buttons/inputs, `8px` corners on cards, and `9999px` full rounding only on ingredient chips and status pills.
- **Typography:** `Poppins` (500–800) for display headlines (`tracking-tight`) and `Plus Jakarta Sans` for UI copy (`line-height: 1.6`), with `tabular-nums` for all match percentages, budgets, and savings.

## 2. Core UI Components & Motion Primitives
- **Icons:** `lucide-react` (`strokeWidth={1.75}`) consistently across navigation, cards, badges, and buttons.
- **Status Pills (`rounded-full px-3 py-1 text-xs font-semibold`):**
  - Matched / In-Pantry / Cooked: Emerald (`bg-emerald-500/10 text-emerald-700 border border-emerald-500/25`)
  - Planned / Cook Time: Amber (`bg-amber-500/10 text-amber-700 border border-amber-500/25`)
  - Missing Ingredients / Urgent: Rose (`bg-rose-500/10 text-rose-700 border border-rose-500/25`)
- **Motion Primitives (`src/components/MotionPrimitives.jsx`):** `FadeInUp`, `StaggerList`, `StaggerItem`, and `InteractiveCard` (crisp `1px` border elevation on hover, zero heavy shadows).
- **Responsiveness:** 100% responsive across mobile (`375px+`), tablet (`768px+`), and desktop (`1280px+`) with zero horizontal overflow.
