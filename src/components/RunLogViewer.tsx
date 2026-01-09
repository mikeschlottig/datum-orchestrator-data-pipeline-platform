import React, { useEffect, useRef } from 'react';
import { LogEntry } from '@shared/types';
import { cn } from '@/lib/utils';
import { Terminal, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
interface RunLogViewerProps {
  logs: LogEntry[];
  className?: string;
}
export function RunLogViewer({ logs, className }: RunLogViewerProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = React.useState(false);
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);
  const handleCopy = () => {
    const text = logs.map(l => `[${l.timestamp}] ${l.level}: ${l.message}`).join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Logs copied to clipboard");
  };
  return (
    <div className={cn("flex flex-col h-full bg-[#0d1117] rounded-lg border border-border overflow-hidden", className)}>
      <div className="flex items-center justify-between px-4 py-2 border-b border-white/10 bg-white/5">
        <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
          <Terminal className="size-3" />
          DIAGNOSTIC_LOGS.TXT
        </div>
        <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-foreground" onClick={handleCopy}>
          {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
        </Button>
      </div>
      <div 
        ref={scrollRef}
        className="flex-1 p-4 font-mono text-xs overflow-y-auto space-y-1.5 selection:bg-primary/30"
      >
        {logs.map((log, i) => (
          <div key={i} className="flex gap-3 leading-relaxed group">
            <span className="text-white/30 shrink-0 select-none">
              {new Date(log.timestamp).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
            <span className={cn(
              "shrink-0 font-bold",
              log.level === 'ERROR' ? "text-red-400" : log.level === 'WARN' ? "text-amber-400" : "text-emerald-400"
            )}>
              {log.level}
            </span>
            <span className="text-slate-300 break-all">{log.message}</span>
          </div>
        ))}
        {logs.length === 0 && (
          <div className="text-white/20 italic">No logs available for this run.</div>
        )}
      </div>
    </div>
  );
}