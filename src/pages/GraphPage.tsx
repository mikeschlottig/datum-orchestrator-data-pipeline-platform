import React, { useCallback, useState, useEffect, useMemo } from 'react';
import { ReactFlow, Controls, Background, useNodesState, useEdgesState, Panel, NodeTypes, BackgroundVariant, MiniMap, Connection, addEdge, ReactFlowProvider, useReactFlow } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getLayoutedElements } from '@/lib/graph-layout';
import { Loader2, RefreshCw, PenTool, Save, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AssetNode } from '@/components/nodes/AssetNode';
import { AssetDetailSheet } from '@/components/AssetDetailSheet';
import { GraphPalette } from '@/components/GraphPalette';
import { Asset } from '@shared/types';
import { toast } from 'sonner';
import type { Node } from '@xyflow/react';
const nodeTypes: NodeTypes = { asset: AssetNode };
function GraphInner() {
  const queryClient = useQueryClient();
  const { screenToFlowPosition } = useReactFlow();
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [isAuthoring, setIsAuthoring] = useState(false);
  const { data: assets = [], isLoading, refetch, isFetching } = useQuery<Asset[]>({
    queryKey: ['assets'],
    queryFn: async () => {
      const res = await fetch('/api/assets');
      const json = await res.json();
      if (!json.success) throw new Error(json.error || 'Failed to fetch assets');
      return json.data || [];
    },
    refetchInterval: isAuthoring ? false : 5000,
  });
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const materializeMutation = useMutation({
    mutationFn: async (assetId: string) => {
      const res = await fetch('/api/materialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assetId })
      });
      return res.json();
    },
    onSuccess: () => {
      toast.success('Materialization triggered');
      queryClient.invalidateQueries({ queryKey: ['assets'] });
    }
  });
  const pipelineUpdateMutation = useMutation({
    mutationFn: async (updatedAssets: Asset[]) => {
      const res = await fetch('/api/pipeline/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assets: updatedAssets })
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      return json.data;
    },
    onSuccess: () => {
      toast.success('Pipeline configuration saved');
      setIsAuthoring(false);
      queryClient.invalidateQueries({ queryKey: ['assets'] });
    },
    onError: (error) => {
      toast.error(error.message);
    }
  });
  const onConnect = useCallback((params: Connection) => {
    setEdges((eds) => addEdge({ ...params, animated: true, style: { strokeWidth: 2 } }, eds));
  }, [setEdges]);
  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);
  const onDrop = useCallback((event: React.DragEvent) => {
    if (!isAuthoring) return;
    event.preventDefault();
    const type = event.dataTransfer.getData('application/reactflow').toString();
    const position = screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    });
    if (!position) return;
    const newNode: Node = {
      id: crypto.randomUUID(),
      type: 'asset',
      position,
      data: {
        label: `${type} Node`,
        group: type,
        status: 'queued' as const,
        onMaterialize: () => {},
      },
    };
    setNodes((nds) => nds.concat(newNode));
  }, [setNodes, isAuthoring, screenToFlowPosition]);
  useEffect(() => {
    if (assets.length > 0 && !isAuthoring) {
      const rfNodes = assets.map((asset) => ({
        id: asset.id,
        type: 'asset',
        data: {
          label: asset.key,
          group: asset.group,
          status: asset.lastStatus,
          onMaterialize: () => materializeMutation.mutate(asset.id),
          estimatedCost: asset.estimatedCostPerRun || 0
        },
        position: asset.position || { x: 0, y: 0 },
      }));
      const rfEdges = assets.flatMap((asset) =>
        asset.upstreams.map((upstreamId) => ({
          id: `e-${upstreamId}-${asset.id}`,
          source: upstreamId,
          target: asset.id,
          animated: asset.lastStatus === 'running',
          style: { stroke: 'hsl(var(--muted-foreground))', strokeWidth: 1.5 },
        }))
      );
      const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(rfNodes, rfEdges);
      setNodes(layoutedNodes);
      setEdges(layoutedEdges);
    }
  }, [assets, isAuthoring, setNodes, setEdges]); // Removed mutations from deps
  const allAssets = useMemo(() => {
    if (!assets) return [];
    const serverAssets = assets.map(asset => {
      const node = nodes.find(n => n.id === asset.id);
      const upstreams = edges.filter(e => e.target === asset.id).map(e => e.source);
      return { ...asset, position: node?.position, upstreams };
    });
    const newAssets = nodes
      .filter(n => !assets.some(a => a.id === n.id))
      .map(node => ({
        id: node.id,
        key: node.data.label,
        group: node.data.group,
        description: 'New manual node creation...',
        upstreams: edges.filter(e => e.target === node.id).map(e => e.source),
        position: node.position || { x: 0, y: 0 },
        lastStatus: undefined,
        history: [],
      } as Asset));
    return [...serverAssets, ...newAssets];
  }, [assets, nodes, edges]);
  const handleSave = () => {
    pipelineUpdateMutation.mutate(allAssets);
  };
  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background/50 backdrop-blur">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="text-sm font-medium animate-pulse">Syncing pipeline graph...</p>
        </div>
      </div>
    );
  }
  return (
    <div className="flex-1 w-full h-full relative flex overflow-hidden">
      {isAuthoring && <GraphPalette />}
      <div className="flex-1 relative" onDragOver={onDragOver} onDrop={onDrop}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={isAuthoring ? onConnect : undefined}
          onNodeClick={(_, node) => setSelectedAssetId(node.id)}
          nodesDraggable={isAuthoring}
          nodesConnectable={isAuthoring}
          elementsSelectable={true}
          fitView
        >
          <Background color="hsl(var(--muted-foreground))" variant={BackgroundVariant.Dots} className="opacity-20" />
          <MiniMap className="bg-background border rounded-lg !bottom-4 !right-4" zoomable pannable />
          <Controls position="bottom-left" className="!bottom-4 !left-4" />
          <Panel position="top-right" className="flex gap-2 bg-background/90 backdrop-blur p-2 rounded-lg border shadow-lg">
            <Button 
              variant={isAuthoring ? "destructive" : "outline"} 
              size="sm" 
              onClick={() => setIsAuthoring(!isAuthoring)}
            >
              {isAuthoring ? <X className="size-4 mr-2" /> : <PenTool className="size-4 mr-2" />}
              {isAuthoring ? 'Cancel Edit' : 'Edit Graph'}
            </Button>
            {isAuthoring && (
              <Button size="sm" onClick={handleSave} disabled={pipelineUpdateMutation.isPending}>
                {pipelineUpdateMutation.isPending ? <Loader2 className="size-4 mr-2 animate-spin" /> : <Save className="size-4 mr-2" />}
                Commit Changes
              </Button>
            )}
            {!isAuthoring && (
              <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
                <RefreshCw className={`size-4 mr-2 ${isFetching ? 'animate-spin' : ''}`} /> Sync
              </Button>
            )}
          </Panel>
        </ReactFlow>
      </div>
      <AssetDetailSheet
        open={!!selectedAssetId}
        onOpenChange={(open) => !open && setSelectedAssetId(null)}
        asset={allAssets?.find(a => a.id === selectedAssetId) || null}
        history={[]}
      />
    </div>
  );
}
export function GraphPage() {
  return (
    <ReactFlowProvider>
      <GraphInner />
    </ReactFlowProvider>
  );
}