import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Play, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { RunStatus } from '@shared/types';
interface AssetNodeProps {
  data: {
    label: string;
    group: string;
    status?: RunStatus;
    onMaterialize: () => void;
  };
}
export const AssetNode = memo(({ data }: AssetNodeProps) => {
  const getStatusIcon = () => {
    switch (data.status) {
      case 'success':
        return <CheckCircle2 className="size-3.5 text-emerald-500" />;
      case 'failed':
        return <AlertCircle className="size-3.5 text-destructive" />;
      case 'running':
        return <Loader2 className="size-3.5 text-blue-500 animate-spin" />;
      default:
        return null;
    }
  };
  return (
    <div className={cn(
      "group relative px-4 py-3 rounded-lg border-2 bg-card shadow-sm transition-all duration-200 min-w-[180px]",
      data.status === 'running' ? "border-blue-500 ring-2 ring-blue-500/20" : "border-border hover:border-primary/50"
    )}>
      <Handle type="target" position={Position.Left} className="w-2 h-2 !bg-muted-foreground border-none" />
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{data.group}</span>
          <div className="flex items-center gap-1.5">
            {getStatusIcon()}
            <button 
              onClick={(e) => { e.stopPropagation(); data.onMaterialize(); }}
              className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-accent rounded"
            >
              <Play className="size-3 text-primary fill-primary" />
            </button>
          </div>
        </div>
        <div className="text-sm font-mono font-semibold truncate text-foreground">{data.label}</div>
      </div>
      <Handle type="source" position={Position.Right} className="w-2 h-2 !bg-muted-foreground border-none" />
      {data.status === 'running' && (
        <div className="absolute -bottom-0.5 left-0 w-full h-0.5 bg-blue-500/20 overflow-hidden rounded-b-lg">
          <div className="h-full bg-blue-500 animate-[shimmer_2s_infinite]" style={{ width: '40%' }} />
        </div>
      )}
    </div>
  );
});
AssetNode.displayName = 'AssetNode';