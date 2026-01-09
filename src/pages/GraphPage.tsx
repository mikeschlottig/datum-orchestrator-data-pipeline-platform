import React, { useCallback, useState, useEffect, useRef, useMemo } from 'react';
import { ReactFlow, Controls, Background, useNodesState, useEdgesState, Panel, NodeTypes, BackgroundVariant, MiniMap, Connection, addEdge } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getLayoutedElements } from '@/lib/graph-layout';
import { Loader2, RefreshCw, PenTool, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AssetNode } from '@/components/nodes/AssetNode';
import { AssetDetailSheet } from '@/components/AssetDetailSheet';
import { GraphPalette } from '@/components/GraphPalette';
import { Asset } from '@shared/types';
import { toast } from 'sonner';
import type { Node, ReactFlowInstance } from '@xyflow/react';
const nodeTypes: NodeTypes = { asset: AssetNode };
export function GraphPage() {
  const queryClient = useQueryClient();
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [isAuthoring, setIsAuthoring] = useState(false);
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const reactFlowRef = useRef<ReactFlowInstance>(null);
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
      return res.json();
    },
    onSuccess: () => {
      toast.success('Pipeline configuration saved');
      setIsAuthoring(false);
      queryClient.invalidateQueries({ queryKey: ['assets'] });
    }
  });
  const onConnect = useCallback((params: Connection) => {
    setEdges((eds) => addEdge({ ...params, animated: true, style: { strokeWidth: 2 } }, eds));
  }, []);

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback((event: React.DragEvent) => {
    if (!isAuthoring) return;
    event.preventDefault();
    const type = event.dataTransfer.getData('application/reactflow').toString();
    const position = reactFlowRef.current?.screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    });
    if (!position) return;
    const newNode: Node = {
      id: crypto.randomUUID(),
      type: 'asset',
      position,
      data: {
        label: `${type} Asset`,
        group: type.toLowerCase(),
        status: 'idle' as const,
        lastStatus: undefined,
        onMaterialize: () => {},
      },
    };
    setNodes((nds) => nds.concat(newNode));
  }, [setNodes, isAuthoring]);
  useEffect(() => {
    if (assets.length > 0 && !isAuthoring) {
      const rfNodes = assets.map((asset) => ({
        id: asset.id,
        type: 'asset',
        data: {
          label: asset.key,
          group: asset.group,
          status: asset.lastStatus,
          onMaterialize: () => materializeMutation.mutate(asset.id)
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
  }, [assets, isAuthoring, materializeMutation]);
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
        description: 'Drag-dropped asset...',
        upstreams: edges.filter(e => e.target === node.id).map(e => e.source),
        position: node.position || { x: 0, y: 0 },
        lastStatus: undefined,
        lastRun: undefined,
        history: [],
      } as Asset));
    return [...serverAssets, ...newAssets];
  }, [assets, nodes, edges]);

  const handleSave = () => {
    pipelineUpdateMutation.mutate(allAssets);
  };
  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }
  return (
    <div className="flex-1 w-full h-full relative flex overflow-hidden">
      {isAuthoring && <GraphPalette />}
      <div ref={reactFlowWrapper} className="flex-1 relative" onDragOver={onDragOver} onDrop={onDrop}>
        <ReactFlow
          ref={reactFlowRef}
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={isAuthoring ? onConnect : undefined}
          onNodeClick={(_, node) => setSelectedAssetId(node.id)}
          fitView
        >
          <Background color="hsl(var(--muted-foreground))" variant={BackgroundVariant.Dots} />
          <MiniMap className="bg-background border rounded-lg" zoomable pannable />
          <Controls />
          <Panel position="top-right" className="flex gap-2 bg-background/80 backdrop-blur p-2 rounded-lg border shadow-sm">
            <Button variant="outline" size="sm" onClick={() => setIsAuthoring(!isAuthoring)}>
              {isAuthoring ? <PenTool className="size-4 mr-2" /> : <PenTool className="size-4 mr-2" />}
              {isAuthoring ? 'Exit Editor' : 'Edit Pipeline'}
            </Button>
            {isAuthoring && (
              <Button size="sm" onClick={handleSave} disabled={pipelineUpdateMutation.isPending}>
                {pipelineUpdateMutation.isPending ? <Loader2 className="size-4 mr-2 animate-spin" /> : <Save className="size-4 mr-2" />}
                Save Changes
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
        asset={assets?.find(a => a.id === selectedAssetId) || null}
        history={[]}
      />
    </div>
  );
}