import React from 'react';
import { Database, Zap, HardDrive, Filter, GitMerge, Search } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
const TEMPLATES = [
  { type: 'Source', icon: Database, color: 'text-blue-500', bg: 'bg-blue-500/10' },
  { type: 'Transformer', icon: Zap, color: 'text-amber-500', bg: 'bg-amber-500/10' },
  { type: 'Aggregator', icon: GitMerge, color: 'text-purple-500', bg: 'bg-purple-500/10' },
  { type: 'Sink', icon: HardDrive, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
  { type: 'Filter', icon: Filter, color: 'text-red-500', bg: 'bg-red-500/10' },
];
export function GraphPalette() {
  const onDragStart = (event: React.DragEvent, nodeType: string) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };
  return (
    <aside className="w-64 border-r bg-muted/30 flex flex-col animate-in slide-in-from-left duration-300">
      <div className="p-4 border-b bg-background">
        <h3 className="font-semibold text-sm mb-3">Asset Templates</h3>
        <div className="relative">
          <Search className="absolute left-2 top-2.5 size-3.5 text-muted-foreground" />
          <Input placeholder="Search blocks..." className="pl-8 h-9 text-xs" />
        </div>
      </div>
      <ScrollArea className="flex-1">
        <div className="p-4 space-y-3">
          {TEMPLATES.map((t) => (
            <div
              key={t.type}
              draggable
              onDragStart={(e) => onDragStart(e, t.type)}
              className="group cursor-grab active:cursor-grabbing p-3 rounded-lg border bg-card hover:border-primary/50 transition-all flex items-center gap-3"
            >
              <div className={`p-2 rounded-md ${t.bg}`}>
                <t.icon className={`size-4 ${t.color}`} />
              </div>
              <div className="flex-1">
                <div className="text-xs font-medium">{t.type}</div>
                <div className="text-[10px] text-muted-foreground">Drag to add</div>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
      <div className="p-4 border-t bg-muted/50 text-[10px] text-muted-foreground leading-relaxed">
        Drag assets onto the canvas to create new nodes. Connect handles to define dependencies.
      </div>
    </aside>
  );
}