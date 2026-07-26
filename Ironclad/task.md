# Task List - Collaborative Task Manager (SVG Visual System)

- [x] SVG Variables & Styling
  - [x] Configure `--svg-stroke` and `--svg-accent` in `app/globals.css`
  - [x] Add `@keyframes` line-draw animations in css
- [x] SVG Components Library (`components/visual-system/`)
  - [x] Create reusable brand icon `IroncladSymbol.tsx`
  - [x] Create viewport blueprint grid composition `BlueprintBackground.tsx` (animated)
  - [x] Create workspace drafting grid `DraftingGridBackground.tsx` (responsive)
  - [x] Create security circuit trace `CircuitBackground.tsx` (responsive)
  - [x] Create soft dot-matrix grid `DotMatrixBackground.tsx` (responsive)
- [x] Integration & Layouts
  - [x] Integrate brand logo symbol in workspace headers and loaders
  - [x] Integrate animated Blueprint Grid on landing page (`app/page.tsx`)
  - [x] Integrate Drafting Grid on workspace details page (`app/workspaces/[workspaceId]/page.tsx`)
  - [x] Verify project builds successfully (`npm run build`)
