# ClassForge — LLD Interview Studio

An open-source **low-level-design (LLD) studio**: draw UML class diagrams on a React Flow canvas, generate idiomatic code in **Java / Python / TypeScript / C#**, practice **18 classic LLD interview problems** against verified reference solutions, and get **scored** on your design.

Sister project to [SystemForge](https://github.com/vijaygupta18) (system design simulator) — same stack, same philosophy: 100% client-side, no backend.

## Features

- **Visual class-diagram editor** — classes, abstract classes, interfaces, enums, records; attributes & methods with visibility, `static` / `final` / `abstract` modifiers, defaults, constructors, generics, and notes.
- **UML-correct relationships** — inheritance, realization, composition, aggregation, association, dependency, each with proper notation (hollow triangle, filled/hollow diamond, open arrow, dashed lines) plus multiplicity, role names, and labels.
- **Drag-and-drop** node palette · pan/zoom canvas · draggable nodes · connect by dragging node→node.
- **Live validation** — flags illegal realizations, multiple concrete inheritance, inheritance cycles, duplicate members, empty enums, and more.
- **Code generation** — 4 languages, with toggles for constructors, getters/setters, `toString`, `equals`/`hashCode`, and doc comments. Multiplicity drives collection types.
- **Problem library** — 18 verified LLD problems (Parking Lot, Splitwise, Elevator, Chess, BookMyShow, Food Delivery, Rate Limiter, LRU Cache, ATM, …) with statements + reference solutions.
- **Practice mode + scoring** — build a solution from the statement, then score it against the reference (classes, relationships, kinds, methods) with actionable feedback.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · [@xyflow/react](https://reactflow.dev) v12 · Zustand v5 · Tailwind v4 · base-ui · lucide-react. Dark theme, `localStorage`-free core, fully static — deploys to Vercel/Netlify/any static host.

## Commands

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build (also type-checks)
npm run lint
```

## Architecture

```
src/
  app/            layout, page, globals.css (theme)
  types/model.ts  domain types (ClassModel, Relationship, Diagram, Problem, …)
  data/problems.ts   18 verified LLD problems
  lib/
    parse.ts      problem-spec parsers + buildModel + grid layout
    codegen.ts    Java / Python / TypeScript / C# generators
    validate.ts   diagram validation rules
  scoring/scorer.ts  practice-mode scoring
  store/diagramStore.ts   Zustand store (single source of truth)
  components/
    canvas/       DiagramCanvas (ReactFlow), nodes/ClassNode, edges/RelEdge (floating UML edges)
    sidebar/      Palette (drag kinds + relationship tools)
    panel/        RightPanel → Inspector / Issues / CodePanel
    layout/       AppShell, TopBar, PracticeBar
    dialogs/      ProblemLibrary, ScoreReport, ModalShell
```

The **domain model** (`ClassModel[]` + `Relationship[]`) is the single source of truth in the Zustand store; React Flow nodes/edges are derived from it, and edges render as floating UML connectors computed from node geometry.

## Correctness

All 18 reference solutions are verified: no illegal realizations/inheritance, no duplicate generated fields, all enums populated, proper design patterns (Strategy, State, Factory, Observer, Chain of Responsibility, Singleton). Content is for interview prep — every design is meant to be correct.

## License

MIT © Vijay Gupta ([@techvijayforyou](https://instagram.com/techvijayforyou))
