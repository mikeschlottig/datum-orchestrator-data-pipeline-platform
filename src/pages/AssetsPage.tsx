import React, { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Search, Database, ArrowRight, Clock } from 'lucide-react';
import { Asset } from '@shared/types';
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
      const json = await res.json();
      if (!json.success) throw new Error('Failed to fetch assets');
      return json.data ?? [];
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
        <div className="border-b">
          <div className="sticky top-0 bg-card z-10 grid grid-cols-[300px_1fr_120px_120px_auto] border-b">
            <div className="w-[300px] px-4 py-3.5 font-medium">Asset Key</div>
            <div className="px-4 py-3.5 font-medium">Group</div>
            <div className="px-4 py-3.5 font-medium">Status</div>
            <div className="px-4 py-3.5 font-medium">Freshness</div>
            <div className="text-right px-4 py-3.5 font-medium">Action</div>
          </div>
        </div>
        <div style={{ height: `${rowVirtualizer.getTotalSize()}px`, position: 'relative' }}>
          {isLoading ? (
            <div className="absolute inset-0 flex items-center justify-center h-24 text-center text-muted-foreground">
              Loading assets...
            </div>
          ) : filteredAssets.length === 0 ? (
            <div className="absolute inset-0 flex items-center justify-center h-24 text-center text-muted-foreground">
              No assets found.
            </div>
          ) : (
            rowVirtualizer.getVirtualItems().map((virtualRow) => {
              const asset = filteredAssets[virtualRow.index];
              return (
                <div
                  key={asset.id}
                  className="hover:bg-muted/50 transition-colors cursor-pointer border-b grid grid-cols-[300px_1fr_120px_120px_auto] absolute w-full h-[64px] [&>div]:px-4 [&>div]:py-3.5"
                  style={{ transform: `translateY(${virtualRow.start}px)` }}
                  onClick={() => setSelectedAssetId(asset.id)}
                >
                  <div className="font-mono font-medium flex items-center gap-2"><Database className="h-4 w-4 text-muted-foreground" /> {asset.key}</div>
                  <div><Badge variant="secondary">{asset.group}</Badge></div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <div className={`size-1.5 rounded-full ${asset.lastStatus === 'success' ? 'bg-emerald-500' : 'bg-destructive'}`} />
                      <span className="text-xs">{asset.lastStatus || 'untracked'}</span>
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground"><Clock className="size-3" /> Fresh</div>
                  </div>
                  <div className="text-right flex justify-end"><button className="text-primary hover:underline text-sm font-medium inline-flex items-center gap-1">Details <ArrowRight className="h-3 w-3" /></button></div>
                </div>
              );
            })
          )}
        </div>
      </div>
      <AssetDetailSheet open={!!selectedAssetId} onOpenChange={(open) => !open && setSelectedAssetId(null)} asset={assets?.find(a => a.id === selectedAssetId) || null} history={[]} />
    </div>
  );
}