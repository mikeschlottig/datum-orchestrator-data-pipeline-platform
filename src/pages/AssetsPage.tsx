import React, { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Search, Filter, Database, ArrowRight, Clock } from 'lucide-react';
import { Asset, Run } from '@shared/types';
import { AssetDetailSheet } from '@/components/AssetDetailSheet';
import { useVirtualizer } from '@tanstack/react-virtual';
export function AssetsPage() {
  const [search, setSearch] = useState(() => localStorage.getItem('asset-search') || '');
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const parentRef = React.useRef<HTMLDivElement>(null);
  const { data: assets, isLoading } = useQuery<Asset[]>({
    queryKey: ['assets'],
    queryFn: async () => {
      const res = await fetch('/api/assets');
      return (await res.json()).data;
    }
  });
  useEffect(() => {
    localStorage.setItem('asset-search', search);
  }, [search]);
  const filteredAssets = useMemo(() => assets?.filter(a =>
    a.key.toLowerCase().includes(search.toLowerCase()) ||
    a.group.toLowerCase().includes(search.toLowerCase())
  ) || [], [assets, search]);
  const rowVirtualizer = useVirtualizer({
    count: filteredAssets.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 64,
    overscan: 10,
  });
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10 space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Asset Catalog</h1>
          <p className="text-muted-foreground">High-performance exploration of your data platform.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search assets..." className="pl-8" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
      </div>
      <div ref={parentRef} className="rounded-md border bg-card h-[600px] overflow-auto relative">
        <Table>
          <TableHeader className="sticky top-0 bg-card z-10">
            <TableRow>
              <TableHead className="w-[300px]">Asset Key</TableHead>
              <TableHead>Group</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Freshness</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody style={{ height: `${rowVirtualizer.getTotalSize()}px`, position: 'relative' }}>
            {isLoading ? (
              <TableRow><TableCell colSpan={5} className="h-24 text-center">Loading assets...</TableCell></TableRow>
            ) : filteredAssets.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="h-24 text-center">No assets found.</TableCell></TableRow>
            ) : (
              rowVirtualizer.getVirtualItems().map((virtualRow) => {
                const asset = filteredAssets[virtualRow.index];
                return (
                  <TableRow
                    key={asset.id}
                    className="hover:bg-muted/50 transition-colors cursor-pointer absolute w-full"
                    style={{ height: '64px', transform: `translateY(${virtualRow.start}px)` }}
                    onClick={() => setSelectedAssetId(asset.id)}
                  >
                    <TableCell className="font-mono font-medium flex items-center gap-2 h-full"><Database className="h-4 w-4 text-muted-foreground" /> {asset.key}</TableCell>
                    <TableCell><Badge variant="secondary">{asset.group}</Badge></TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <div className={`size-1.5 rounded-full ${asset.lastStatus === 'success' ? 'bg-emerald-500' : 'bg-destructive'}`} />
                        <span className="text-xs">{asset.lastStatus || 'untracked'}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground"><Clock className="size-3" /> Fresh</div>
                    </TableCell>
                    <TableCell className="text-right"><button className="text-primary hover:underline text-sm font-medium inline-flex items-center gap-1">Details <ArrowRight className="h-3 w-3" /></button></TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
      <AssetDetailSheet open={!!selectedAssetId} onOpenChange={(open) => !open && setSelectedAssetId(null)} asset={assets?.find(a => a.id === selectedAssetId) || null} history={[]} />
    </div>
  );
}