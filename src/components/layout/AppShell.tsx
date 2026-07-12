"use client";

import { useEffect, useState } from "react";
import { TopBar } from "./TopBar";
import { Palette } from "@/components/sidebar/Palette";
import { DiagramCanvas } from "@/components/canvas/DiagramCanvas";
import { CanvasTabBar } from "@/components/canvas/CanvasTabBar";
import { RightPanel } from "@/components/panel/RightPanel";
import { ProblemLibrary } from "@/components/dialogs/ProblemLibrary";
import { ScoreReport } from "@/components/dialogs/ScoreReport";
import { SupportDialog } from "@/components/dialogs/SupportDialog";
import { PracticeBar } from "@/components/layout/PracticeBar";
import { PenToolbar } from "@/components/canvas/PenToolbar";
import { useDiagram } from "@/store/diagramStore";
import { usePenStore } from "@/store/penStore";
import { PROBLEMS } from "@/data/problems";

export function AppShell() {
  const [problemsOpen, setProblemsOpen] = useState(false);
  const [scoreOpen, setScoreOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const loadProblem = useDiagram((s) => s.loadProblem);

  // Rehydrate persisted state, then seed a sample only if nothing was saved.
  useEffect(() => {
    usePenStore.persist.rehydrate();
    Promise.resolve(useDiagram.persist.rehydrate()).then(() => {
      const main = useDiagram.getState().tabs.find((t) => t.id === "main");
      if (!main || (main.classes.length === 0 && !main.problemTitle)) loadProblem(PROBLEMS[0]);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex h-full flex-col bg-background">
      <TopBar onOpenProblems={() => setProblemsOpen(true)} onScore={() => setScoreOpen(true)} onSupport={() => setSupportOpen(true)} />
      <div className="flex min-h-0 flex-1">
        <Palette />
        <div className="flex min-w-0 flex-1 flex-col">
          <CanvasTabBar />
          <div className="relative min-h-0 flex-1">
            <PracticeBar />
            <DiagramCanvas />
          </div>
        </div>
        <RightPanel />
      </div>
      <PenToolbar />
      <ProblemLibrary open={problemsOpen} onClose={() => setProblemsOpen(false)} />
      <ScoreReport open={scoreOpen} onClose={() => setScoreOpen(false)} />
      <SupportDialog open={supportOpen} onClose={() => setSupportOpen(false)} />
    </div>
  );
}
