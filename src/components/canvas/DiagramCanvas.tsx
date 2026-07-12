"use client";

import { useCallback, useMemo, useRef } from "react";
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  ConnectionMode,
  ReactFlowProvider,
  useReactFlow,
  type Node,
  type Edge,
  type NodeChange,
  type EdgeChange,
  type Connection,
  type NodeTypes,
  type EdgeTypes,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { ClassNode } from "./nodes/ClassNode";
import { RelEdge } from "./edges/RelEdge";
import { useDiagram } from "@/store/diagramStore";
import type { Stereotype } from "@/types/model";

const nodeTypes: NodeTypes = { classNode: ClassNode };
const edgeTypes: EdgeTypes = { relEdge: RelEdge };

function Flow() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const { screenToFlowPosition } = useReactFlow();
  const classes = useDiagram((s) => s.classes);
  const rels = useDiagram((s) => s.rels);
  const selected = useDiagram((s) => s.selected);
  const relTool = useDiagram((s) => s.relTool);
  const moveClass = useDiagram((s) => s.moveClass);
  const deleteClass = useDiagram((s) => s.deleteClass);
  const deleteRel = useDiagram((s) => s.deleteRel);
  const addRel = useDiagram((s) => s.addRel);
  const addClass = useDiagram((s) => s.addClass);
  const select = useDiagram((s) => s.select);

  const nodes: Node[] = useMemo(
    () =>
      classes.map((c) => ({
        id: c.id,
        type: "classNode",
        position: { x: c.x, y: c.y },
        data: c as unknown as Record<string, unknown>,
        selected: selected?.kind === "class" && selected.id === c.id,
      })),
    [classes, selected]
  );

  const edges: Edge[] = useMemo(
    () =>
      rels.map((r) => ({
        id: r.id,
        source: r.from,
        target: r.to,
        type: "relEdge",
        data: { rel: r },
        selected: selected?.kind === "rel" && selected.id === r.id,
      })),
    [rels, selected]
  );

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      for (const ch of changes) {
        if (ch.type === "position" && ch.position) moveClass(ch.id, ch.position.x, ch.position.y);
        else if (ch.type === "remove") deleteClass(ch.id);
      }
    },
    [moveClass, deleteClass]
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      for (const ch of changes) if (ch.type === "remove") deleteRel(ch.id);
    },
    [deleteRel]
  );

  const onConnect = useCallback(
    (c: Connection) => {
      if (c.source && c.target) addRel(c.source, c.target, relTool);
    },
    [addRel, relTool]
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const kind = e.dataTransfer.getData("application/lld-kind") as Stereotype;
      if (!kind) return;
      const pos = screenToFlowPosition({ x: e.clientX, y: e.clientY });
      addClass(kind, pos.x - 88, pos.y - 40);
    },
    [screenToFlowPosition, addClass]
  );

  return (
    <div ref={wrapRef} className="h-full w-full" onDrop={onDrop} onDragOver={(e) => e.preventDefault()}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={(_, n) => select({ kind: "class", id: n.id })}
        onEdgeClick={(_, ed) => select({ kind: "rel", id: ed.id })}
        onPaneClick={() => select(null)}
        connectionMode={ConnectionMode.Loose}
        proOptions={{ hideAttribution: true }}
        minZoom={0.25}
        maxZoom={2.5}
        fitView
        fitViewOptions={{ padding: 0.3, maxZoom: 1 }}
        defaultEdgeOptions={{ type: "relEdge" }}
      >
        <Background variant={BackgroundVariant.Dots} gap={26} size={1.4} color="var(--z-700)" />
        <Controls className="!border-zinc-700 !bg-zinc-900 [&_button]:!border-zinc-700 [&_button]:!bg-zinc-900 [&_button]:!fill-zinc-300 [&_button:hover]:!bg-zinc-800" />
      </ReactFlow>
    </div>
  );
}

export function DiagramCanvas() {
  return (
    <ReactFlowProvider>
      <Flow />
    </ReactFlowProvider>
  );
}
