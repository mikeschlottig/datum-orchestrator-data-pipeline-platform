import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Play, CheckCircle2, AlertCircle, Loader2, DollarSign } from 'lucide-react';
import { cn } from '@/lib/utils';
import { RunStatus } from '@shared/types';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
interface AssetNodeProps {
  data: {
    label: string;
    group: string;
    status?: RunStatus;
    estimatedCost?: number;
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
  const isRunning = data.status === 'running';
  return (
    <div className={cn(
      "group relative px-4 py-3 rounded-lg border-2 bg-card shadow-lg transition-all duration-300 min-w-[200px]",
      isRunning ? "border-blue-500 ring-4 ring-blue-500/10" : "border-border hover:border-primary/60 hover:shadow-primary/5"
    )}>
      <Handle type="target" position={Position.Left} className="w-2.5 h-2.5 !bg-muted-foreground border-none hover:!bg-primary" />
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest bg-muted px-1.5 py-0.5 rounded leading-none">
            {data.group}
          </span>
          <div className="flex items-center gap-1.5">
            {getStatusIcon()}
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    disabled={isRunning}
                    onClick={(e) => { e.stopPropagation(); data.onMaterialize(); }}
                    className={cn(
                      "transition-all p-1.5 rounded-md",
                      isRunning ? "opacity-30 cursor-not-allowed" : "opacity-0 group-hover:opacity-100 hover:bg-accent"
                    )}
                  >
                    <Play className="size-3 text-primary fill-primary" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top">Materialize Now</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>
        <div className="text-sm font-mono font-bold truncate text-foreground flex items-center gap-2">
          {data.label}
        </div>
        {data.estimatedCost !== undefined && data.estimatedCost > 0 && (
          <div className="flex items-center gap-1 text-[9px] font-mono text-emerald-500 font-bold opacity-80">
            <DollarSign className="size-2" />
            {data.estimatedCost.toFixed(3)} avg
          </div>
        )}
      </div>
      <Handle type="source" position={Position.Right} className="w-2.5 h-2.5 !bg-muted-foreground border-none hover:!bg-primary" />
      {isRunning && (
        <div className="absolute -bottom-1 left-0 w-full h-1 bg-blue-500/20 overflow-hidden rounded-b-lg">
          <div className="h-full bg-blue-500 animate-shimmer" style={{ width: '40%' }} />
        </div>
      )}
    </div>
  );
});
AssetNode.displayName = 'AssetNode';