"use client";

import { useCallback, useEffect } from "react";
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  ConnectionMode,
  ReactFlowProvider,
  useReactFlow,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  type Connection,
  type NodeTypes,
  type EdgeTypes,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { ClassNode } from "./nodes/ClassNode";
import { StickyNode } from "./nodes/StickyNode";
import { RelEdge } from "./edges/RelEdge";
import { PenOverlay } from "./PenOverlay";
import { useDiagram, useActive } from "@/store/diagramStore";
import { setFlowInstance } from "@/lib/exportCanvas";
import type { Stereotype, ClassModel, Relationship } from "@/types/model";

const nodeTypes: NodeTypes = { classNode: ClassNode, stickyNode: StickyNode };
const edgeTypes: EdgeTypes = { relEdge: RelEdge };

function toData(c: ClassModel): Record<string, unknown> {
  return c as unknown as Record<string, unknown>;
}

function Flow() {
  const { screenToFlowPosition } = useReactFlow();
  const classes = useActive((t) => t.classes);
  const rels = useActive((t) => t.rels);
  const stickies = useActive((t) => t.stickies);
  const readOnly = useActive((t) => t.readOnly);
  const selected = useDiagram((s) => s.selected);
  const relTool = useDiagram((s) => s.relTool);
  const moveClass = useDiagram((s) => s.moveClass);
  const deleteClass = useDiagram((s) => s.deleteClass);
  const deleteRel = useDiagram((s) => s.deleteRel);
  const addRel = useDiagram((s) => s.addRel);
  const addClass = useDiagram((s) => s.addClass);
  const addSticky = useDiagram((s) => s.addSticky);
  const moveSticky = useDiagram((s) => s.moveSticky);
  const deleteSticky = useDiagram((s) => s.deleteSticky);
  const select = useDiagram((s) => s.select);

  const [rfNodes, setRfNodes, onNodesChange] = useNodesState<Node>([]);
  const [rfEdges, setRfEdges, onEdgesChange] = useEdgesState<Edge>([]);

  // Reconcile store -> React Flow. Preserve React Flow's measured size and live
  // position on existing nodes; add/remove/refresh data for the rest.
  useEffect(() => {
    setRfNodes((prev) => {
      const byId = new Map(prev.map((n) => [n.id, n]));
      const classNodes: Node[] = classes.map((c) => {
        const ex = byId.get(c.id);
        if (ex) return { ...ex, data: toData(c), selected: selected?.kind === "class" && selected.id === c.id };
        return { id: c.id, type: "classNode", position: { x: c.x, y: c.y }, data: toData(c), selected: selected?.kind === "class" && selected.id === c.id } as Node;
      });
      const stickyNodes: Node[] = (stickies ?? []).map((s) => {
        const ex = byId.get(s.id);
        const data = s as unknown as Record<string, unknown>;
        const style = { width: s.w ?? 210, height: s.h ?? 150 };
        return ex ? { ...ex, data, style } : ({ id: s.id, type: "stickyNode", position: { x: s.x, y: s.y }, data, style } as Node);
      });
      return [...stickyNodes, ...classNodes];
    });
  }, [classes, stickies, selected, setRfNodes]);

  useEffect(() => {
    setRfEdges(
      rels.map((r: Relationship) => ({
        id: r.id,
        source: r.from,
        target: r.to,
        type: "relEdge",
        data: { rel: r },
        selected: selected?.kind === "rel" && selected.id === r.id,
      }))
    );
  }, [rels, selected, setRfEdges]);

  const onConnect = useCallback(
    (c: Connection) => {
      if (c.source && c.target) addRel(c.source, c.target, relTool);
    },
    [addRel, relTool]
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const kind = e.dataTransfer.getData("application/lld-kind");
      if (!kind) return;
      const pos = screenToFlowPosition({ x: e.clientX, y: e.clientY });
      if (kind === "sticky") addSticky(pos.x - 95, pos.y - 40);
      else addClass(kind as Stereotype, pos.x - 88, pos.y - 40);
    },
    [screenToFlowPosition, addClass, addSticky]
  );

  return (
    <div className="relative h-full w-full" onDrop={onDrop} onDragOver={(e) => e.preventDefault()}>
      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeDragStop={(_, n) => (n.type === "stickyNode" ? moveSticky(n.id, n.position.x, n.position.y) : moveClass(n.id, n.position.x, n.position.y))}
        onNodesDelete={(deleted) => deleted.forEach((n) => (n.type === "stickyNode" ? deleteSticky(n.id) : deleteClass(n.id)))}
        onEdgesDelete={(deleted) => deleted.forEach((ed) => deleteRel(ed.id))}
        onNodeClick={(_, n) => n.type !== "stickyNode" && select({ kind: "class", id: n.id })}
        onEdgeClick={(_, ed) => select({ kind: "rel", id: ed.id })}
        onPaneClick={() => select(null)}
        onInit={setFlowInstance}
        connectionMode={ConnectionMode.Loose}
        connectionRadius={70}
        nodesDraggable={!readOnly}
        nodesConnectable={!readOnly}
        proOptions={{ hideAttribution: true }}
        minZoom={0.2}
        maxZoom={2.5}
        fitView
        fitViewOptions={{ padding: 0.3, maxZoom: 1 }}
      >
        <Background variant={BackgroundVariant.Dots} gap={26} size={1.4} color="var(--z-700)" />
        <Controls className="!border-zinc-700 !bg-zinc-900 [&_button]:!border-zinc-700 [&_button]:!bg-zinc-900 [&_button]:!fill-zinc-300 [&_button:hover]:!bg-zinc-800" />
      </ReactFlow>
      <PenOverlay />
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
