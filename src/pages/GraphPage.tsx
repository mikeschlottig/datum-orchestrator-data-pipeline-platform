import React, { useCallback } from 'react';
import { ReactFlow, Controls, Background, useNodesState, useEdgesState, Panel, NodeTypes } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getLayoutedElements } from '@/lib/graph-layout';
import { Loader2, GitMerge, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AssetNode } from '@/components/nodes/AssetNode';
import { Asset } from '@shared/types';
import { toast } from 'sonner';
const nodeTypes: NodeTypes = {
  asset: AssetNode,
};
export function GraphPage() {
  const queryClient = useQueryClient();
  const { data: assets, isLoading, refetch, isFetching } = useQuery<Asset[]>({
    queryKey: ['assets'],
    queryFn: async () => {
      const res = await fetch('/api/assets');
      return (await res.json()).data;
    },
    refetchInterval: 5000,
  });
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const materializeMutation = useMutation({
    mutationFn: async (assetId: string) => {
      const res = await fetch('/api/materialize', {
        method: 'POST',
        body: JSON.stringify({ assetId }),
        headers: { 'Content-Type': 'application/json' }
      });
      return res.json();
    },
    onSuccess: () => {
      toast.success('Materialization triggered');
      queryClient.invalidateQueries({ queryKey: ['assets'] });
      queryClient.invalidateQueries({ queryKey: ['runs'] });
    }
  });
  React.useEffect(() => {
    if (assets) {
      const rfNodes = assets.map((asset) => ({
        id: asset.id,
        type: 'asset',
        data: { 
          label: asset.key, 
          group: asset.group, 
          status: asset.lastStatus,
          onMaterialize: () => materializeMutation.mutate(asset.id)
        },
        position: { x: 0, y: 0 },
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
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        fitView
        minZoom={0.1}
        maxZoom={1.5}
      >
        <Background color="hsl(var(--muted-foreground))" gap={24} size={1} variant="dots" />
        <Controls />
        <Panel position="top-right" className="flex gap-2 bg-background/80 backdrop-blur p-2 rounded-lg border shadow-sm">
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            {isFetching ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <RefreshCw className="h-4 w-4 mr-2" />}
            Sync
          </Button>
          <Button size="sm" onClick={() => toast.info("Batch materialization not yet implemented in DO")}>
            <GitMerge className="h-4 w-4 mr-2" />
            Materialize All
          </Button>
        </Panel>
      </ReactFlow>
    </div>
  );
}