"use client";

import { useEffect, useState } from "react";
import { TopBar } from "./TopBar";
import { Palette } from "@/components/sidebar/Palette";
import { DiagramCanvas } from "@/components/canvas/DiagramCanvas";
import { RightPanel } from "@/components/panel/RightPanel";
import { ProblemLibrary } from "@/components/dialogs/ProblemLibrary";
import { ScoreReport } from "@/components/dialogs/ScoreReport";
import { SupportDialog } from "@/components/dialogs/SupportDialog";
import { PracticeBar } from "@/components/layout/PracticeBar";
import { useDiagram } from "@/store/diagramStore";
import { PROBLEMS } from "@/data/problems";

export function AppShell() {
  const [problemsOpen, setProblemsOpen] = useState(false);
  const [scoreOpen, setScoreOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const loadProblem = useDiagram((s) => s.loadProblem);

  // Seed with a sample problem on first mount if the canvas is empty.
  useEffect(() => {
    if (useDiagram.getState().classes.length === 0) loadProblem(PROBLEMS[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex h-full flex-col bg-background">
      <TopBar onOpenProblems={() => setProblemsOpen(true)} onScore={() => setScoreOpen(true)} onSupport={() => setSupportOpen(true)} />
      <div className="flex min-h-0 flex-1">
        <Palette />
        <div className="relative min-w-0 flex-1">
          <PracticeBar />
          <DiagramCanvas />
        </div>
        <RightPanel />
      </div>
      <ProblemLibrary open={problemsOpen} onClose={() => setProblemsOpen(false)} />
      <ScoreReport open={scoreOpen} onClose={() => setScoreOpen(false)} />
      <SupportDialog open={supportOpen} onClose={() => setSupportOpen(false)} />
    </div>
  );
}
