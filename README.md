<div align="center">

<img src="assets/hero.svg" alt="ClassForge — the LLD Interview Studio" width="840" />

# ClassForge

### The LLD Interview Studio

**Draw UML class diagrams on a canvas → generate real code in 6 languages → practice classic low-level-design problems → get scored against verified solutions.**

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![React Flow](https://img.shields.io/badge/React_Flow-12-FF4A8D)](https://reactflow.dev)
[![Tailwind](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-22C55E)](#license)

### [▶ Live demo](https://lld-simulator-zeta.vercel.app/)

*100% client-side · no backend · deploys anywhere static · sister project to [SystemForge](https://github.com/vijaygupta18)*

</div>

---

## Why

Low-level design interviews ask you to turn a vague prompt — *"design a parking lot"* — into a clean class model: the right classes, the right relationships, the right patterns. **ClassForge is the practice ground.** Build the diagram visually, see it become idiomatic code, and measure your solution against a verified reference — the same loop SystemForge gives to system design.

<div align="center">

<img src="assets/pipeline.svg" alt="Draw diagram → Validate → Generate code → Practice &amp; score" width="920" />

</div>

---

## Features

| | |
|---|---|
| **Visual editor** | Classes, abstract classes, interfaces, enums, records — with attributes & methods, visibility (`+ - # ~`), `static` / `final` / `abstract` modifiers, defaults, constructors, generics, and notes. |
| **UML-correct relationships** | Inheritance, realization, composition, aggregation, association, dependency — each with proper notation (hollow triangle, filled/hollow diamond, open arrow, dashed lines), plus multiplicity, role names, and labels. |
| **Drag & drop** | Drag node kinds from the palette onto the canvas; pan/zoom; connect by dragging node → node. |
| **Live validation** | Flags illegal realizations, multiple concrete inheritance, inheritance cycles, duplicate members, empty enums, and more. |
| **Code generation** | **6 languages** with toggles for constructors, getters/setters, `toString`, `equals`/`hashCode`, and doc comments. Multiplicity drives collection types. |
| **Problem library** | **18 verified LLD problems** with statements + reference solutions. |
| **Practice mode + scoring** | Build a solution from the statement, then score it against the reference across classes, relationships, kinds, and methods — with actionable feedback. |

### Code generation → 6 languages

`Java` · `Python` · `TypeScript` · `JavaScript` · `C++` · `C#`

Each is idiomatic: Java `record`/`enum`, Python `@dataclass`/`Enum`/`ABC`, TypeScript access modifiers, ES2022 `#private` fields, C++ `enum class` with `public:`/`private:` sections and pure-virtual interfaces, C# auto-properties. Types map across languages (`String → str / string / std::string`, collections, etc.).

---

## Problem library

<table>
<tr><th align="left">Easy</th><th align="left">Medium</th><th align="left">Hard</th></tr>
<tr valign="top">
<td>

- Tic-Tac-Toe
- Snake & Ladder

</td>
<td>

- Parking Lot
- Splitwise
- Vending Machine
- Library Management
- ATM Machine
- LRU Cache
- Rate Limiter
- Notification System
- Logging Framework
- Stack Overflow
- Car Rental

</td>
<td>

- Elevator System
- Chess Game
- Movie Ticket Booking
- Food Delivery
- Digital Wallet

</td>
</tr>
</table>

Every design uses the canonical pattern for the problem — Strategy, State, Factory, Observer, Chain of Responsibility, Singleton — and is grounded in the [`awesome-low-level-design`](https://github.com/ashishps1/awesome-low-level-design) reference set.

---

## Quick start

```bash
git clone <repo-url> && cd lld-simulator
npm install
npm run dev        # http://localhost:3000
```

```bash
npm run build      # production build (also type-checks)
npm run lint       # eslint
```

Static output — deploy to Vercel, Netlify, or any static host.

---

## Architecture

```
src/
├── app/                    layout, page, globals.css (dark theme)
├── types/model.ts          domain types (ClassModel, Relationship, Diagram, Problem…)
├── data/problems.ts        18 verified LLD problems
├── lib/
│   ├── parse.ts            problem-spec parsers · buildModel · grid layout
│   ├── codegen.ts          Java · Python · TypeScript · JavaScript · C++ · C#
│   └── validate.ts         diagram validation rules
├── scoring/scorer.ts       practice-mode scoring
├── store/diagramStore.ts   Zustand store (single source of truth)
└── components/
    ├── canvas/             DiagramCanvas (React Flow) · ClassNode · RelEdge (floating UML edges)
    ├── sidebar/            Palette (drag kinds + relationship tools)
    ├── panel/              RightPanel → Inspector · Issues · CodePanel
    ├── layout/             AppShell · TopBar · PracticeBar
    └── dialogs/            ProblemLibrary · ScoreReport · SupportDialog
```

The **domain model** (`ClassModel[]` + `Relationship[]`) is the single source of truth in the Zustand store; React Flow nodes/edges are derived from it, and edges render as floating UML connectors computed from node geometry.

---

## Correctness

This is interview prep — the designs must be *right*.

- Every reference solution is **verified programmatically**: 0 validation errors, self-scores 100/100, all 6 languages generate clean code (no `undefined`, balanced braces, no leftover entities).
- Solutions were **independently audited** by design reviewers against the canonical LLD reference set.
- No illegal realizations/inheritance, no duplicate generated fields, all enums populated, proper design patterns throughout.

---

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · [@xyflow/react](https://reactflow.dev) v12 · Zustand v5 · Tailwind v4 · base-ui · lucide-react. Dark theme, fully static, no backend.

---

## License

MIT © Vijay Gupta ([@techvijayforyou](https://instagram.com/techvijayforyou))

<div align="center"><sub>Built for engineers preparing for low-level-design interviews.</sub></div>
