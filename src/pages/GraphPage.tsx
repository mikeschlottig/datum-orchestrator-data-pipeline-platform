import React, { useCallback, useState } from 'react';
import { ReactFlow, Controls, Background, useNodesState, useEdgesState, Panel, NodeTypes, BackgroundVariant } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getLayoutedElements } from '@/lib/graph-layout';
import { Loader2, GitMerge, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AssetNode } from '@/components/nodes/AssetNode';
import { AssetDetailSheet } from '@/components/AssetDetailSheet';
import { Asset, Run } from '@shared/types';
import { toast } from 'sonner';
const nodeTypes: NodeTypes = {
  asset: AssetNode,
};
export function GraphPage() {
  const queryClient = useQueryClient();
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const { data: assets, isLoading, refetch, isFetching } = useQuery<Asset[]>({
    queryKey: ['assets'],
    queryFn: async () => {
      const res = await fetch('/api/assets');
      return (await res.json()).data;
    },
    refetchInterval: 5000,
  });
  const { data: assetDetails } = useQuery<{asset: Asset, history: Run[]}>({
    queryKey: ['asset-details', selectedAssetId],
    queryFn: async () => {
      if (!selectedAssetId) return null;
      const res = await fetch(`/api/assets/${selectedAssetId}`);
      return (await res.json()).data;
    },
    enabled: !!selectedAssetId,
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
    }
  });
  const materializeAllMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/materialize/all', { method: 'POST' });
      return res.json();
    },
    onSuccess: (data) => {
      toast.success(data.data.message || 'Batch materialization triggered');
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
  }, [assets, setNodes, setEdges, materializeMutation]);
  const onNodeClick = useCallback((_: any, node: any) => {
    setSelectedAssetId(node.id);
  }, []);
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
        onNodeClick={onNodeClick}
        fitView
        minZoom={0.1}
        maxZoom={1.5}
      >
        <Background color="hsl(var(--muted-foreground))" gap={24} size={1} variant={BackgroundVariant.Dots} />
        <Controls />
        <Panel position="top-right" className="flex gap-2 bg-background/80 backdrop-blur p-2 rounded-lg border shadow-sm">
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            {isFetching ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <RefreshCw className="h-4 w-4 mr-2" />}
            Sync
          </Button>
          <Button size="sm" onClick={() => materializeAllMutation.mutate()} disabled={materializeAllMutation.isPending}>
            {materializeAllMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <GitMerge className="h-4 w-4 mr-2" />}
            Materialize All
          </Button>
        </Panel>
      </ReactFlow>
      <AssetDetailSheet 
        open={!!selectedAssetId} 
        onOpenChange={(open) => !open && setSelectedAssetId(null)}
        asset={assetDetails?.asset ?? null}
        history={assetDetails?.history ?? []}
      />
    </div>
  );
}