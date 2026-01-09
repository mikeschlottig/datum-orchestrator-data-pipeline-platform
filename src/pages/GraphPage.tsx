import React, { useMemo } from 'react';
import { ReactFlow, Controls, Background, useNodesState, useEdgesState, Panel } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useQuery } from '@tanstack/react-query';
import { getLayoutedElements } from '@/lib/graph-layout';
import { Loader2, GitMerge, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Asset } from '@shared/types';
export function GraphPage() {
  const { data: assets, isLoading, refetch, isFetching } = useQuery<Asset[]>({
    queryKey: ['assets'],
    queryFn: async () => {
      const res = await fetch('/api/assets');
      return (await res.json()).data;
    }
  });
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  React.useEffect(() => {
    if (assets) {
      const rfNodes = assets.map((asset) => ({
        id: asset.id,
        data: { label: (
          <div className="px-4 py-2 shadow-sm rounded-md border-2 border-primary/20 bg-card min-w-[150px]">
            <div className="text-[10px] font-bold text-muted-foreground uppercase mb-1 tracking-wider">{asset.group}</div>
            <div className="text-sm font-mono font-medium truncate">{asset.key}</div>
          </div>
        ) },
        position: { x: 0, y: 0 },
        className: 'bg-transparent border-none p-0',
      }));
      const rfEdges = assets.flatMap((asset) =>
        asset.upstreams.map((upstreamId) => ({
          id: `e-${upstreamId}-${asset.id}`,
          source: upstreamId,
          target: asset.id,
          animated: true,
          style: { stroke: 'hsl(var(--primary))', strokeWidth: 1.5 },
        }))
      );
      const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(rfNodes, rfEdges);
      setNodes(layoutedNodes);
      setEdges(layoutedEdges);
    }
  }, [assets, setNodes, setEdges]);
  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  return (
    <div className="flex-1 w-full h-full relative">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        fitView
        minZoom={0.2}
        maxZoom={1.5}
      >
        <Background color="hsl(var(--muted-foreground))" gap={20} size={1} />
        <Controls />
        <Panel position="top-right" className="flex gap-2 bg-background/80 backdrop-blur p-2 rounded-lg border shadow-sm">
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            {isFetching ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <RefreshCw className="h-4 w-4 mr-2" />}
            Refresh Lineage
          </Button>
          <Button size="sm">
            <GitMerge className="h-4 w-4 mr-2" />
            Materialize All
          </Button>
        </Panel>
        <Panel position="top-left" className="bg-background/80 backdrop-blur p-4 rounded-lg border shadow-sm max-w-xs">
          <h2 className="text-sm font-semibold mb-1">Asset Lineage</h2>
          <p className="text-xs text-muted-foreground">Interactive dependency graph showing data flow from raw sources to aggregate tables.</p>
        </Panel>
      </ReactFlow>
    </div>
  );
}