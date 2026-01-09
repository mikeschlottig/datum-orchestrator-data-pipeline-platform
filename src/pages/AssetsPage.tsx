import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Search, Filter, Database, ArrowRight } from 'lucide-react';
import { Asset, Run } from '@shared/types';
import { AssetDetailSheet } from '@/components/AssetDetailSheet';
export function AssetsPage() {
  const [search, setSearch] = useState('');
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const { data: assets, isLoading } = useQuery<Asset[]>({
    queryKey: ['assets'],
    queryFn: async () => {
      const res = await fetch('/api/assets');
      return (await res.json()).data;
    }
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
  const filteredAssets = assets?.filter(a =>
    a.key.toLowerCase().includes(search.toLowerCase()) ||
    a.group.toLowerCase().includes(search.toLowerCase())
  );
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10 space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Asset Catalog</h1>
          <p className="text-muted-foreground">Discover and explore data assets across the platform.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search assets..."
              className="pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Badge variant="outline" className="h-9 px-3 gap-1">
            <Filter className="h-3.5 w-3.5" />
            Filter
          </Badge>
        </div>
      </div>
      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[300px]">Asset Key</TableHead>
              <TableHead>Group</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Description</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">Loading assets...</TableCell>
              </TableRow>
            ) : filteredAssets?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">No assets found matching your criteria.</TableCell>
              </TableRow>
            ) : filteredAssets?.map((asset) => (
              <TableRow key={asset.id} className="hover:bg-muted/50 transition-colors cursor-pointer" onClick={() => setSelectedAssetId(asset.id)}>
                <TableCell className="font-mono font-medium">
                  <div className="flex items-center gap-2">
                    <Database className="h-4 w-4 text-muted-foreground" />
                    {asset.key}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className="font-normal">
                    {asset.group}
                  </Badge>
                </TableCell>
                <TableCell>
                  {asset.lastStatus ? (
                    <div className="flex items-center gap-1.5">
                      <div className={`size-1.5 rounded-full ${asset.lastStatus === 'success' ? 'bg-emerald-500' : asset.lastStatus === 'running' ? 'bg-blue-500 animate-pulse' : 'bg-destructive'}`} />
                      <span className="text-xs capitalize">{asset.lastStatus}</span>
                    </div>
                  ) : <span className="text-xs text-muted-foreground">Untracked</span>}
                </TableCell>
                <TableCell className="max-w-[300px] truncate text-muted-foreground text-sm">
                  {asset.description}
                </TableCell>
                <TableCell className="text-right">
                  <button className="text-primary hover:underline text-sm font-medium inline-flex items-center gap-1">
                    Details <ArrowRight className="h-3 w-3" />
                  </button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <AssetDetailSheet 
        open={!!selectedAssetId} 
        onOpenChange={(open) => !open && setSelectedAssetId(null)}
        asset={assetDetails?.asset ?? null}
        history={assetDetails?.history ?? []}
      />
    </div>
  );
}