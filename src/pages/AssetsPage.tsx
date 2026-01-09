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
import { Asset } from '@shared/types';
export function AssetsPage() {
  const [search, setSearch] = useState('');
  const { data: assets, isLoading } = useQuery<Asset[]>({
    queryKey: ['assets'],
    queryFn: async () => {
      const res = await fetch('/api/assets');
      return (await res.json()).data;
    }
  });
  const filteredAssets = assets?.filter(a => 
    a.key.toLowerCase().includes(search.toLowerCase()) || 
    a.group.toLowerCase().includes(search.toLowerCase())
  );
  return (
    <div className="space-y-6 animate-fade-in">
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
              <TableHead>Description</TableHead>
              <TableHead>Upstreams</TableHead>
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
              <TableRow key={asset.id}>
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
                <TableCell className="max-w-[300px] truncate text-muted-foreground text-sm">
                  {asset.description}
                </TableCell>
                <TableCell>
                  <div className="flex -space-x-1">
                    {asset.upstreams.map((u) => (
                      <div key={u} className="size-5 rounded-full bg-accent border-2 border-background flex items-center justify-center">
                        <span className="text-[8px] font-bold">U</span>
                      </div>
                    ))}
                    {asset.upstreams.length === 0 && <span className="text-xs text-muted-foreground">None</span>}
                  </div>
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
    </div>
  );
}