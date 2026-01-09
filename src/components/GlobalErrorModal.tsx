import React from 'react';
import { AlertCircle, RotateCcw, Copy, X } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
interface GlobalErrorModalProps {
  error: Error | null;
  onClear: () => void;
  onRetry: () => void;
}
export function GlobalErrorModal({ error, onClear, onRetry }: GlobalErrorModalProps) {
  const handleCopy = () => {
    if (error) {
      navigator.clipboard.writeText(error.stack || error.message);
      toast.success("Error details copied to clipboard");
    }
  };
  return (
    <Dialog open={!!error} onOpenChange={(open) => !open && onClear()}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <div className="flex items-center gap-3 text-destructive mb-2">
            <div className="p-2 rounded-full bg-destructive/10">
              <AlertCircle className="size-6" />
            </div>
            <DialogTitle>System Interruption</DialogTitle>
          </div>
          <DialogDescription className="text-sm">
            The datum orchestrator encountered an unexpected error. This may be due to a network disruption or an invalid pipeline configuration.
          </DialogDescription>
        </DialogHeader>
        {error && (
          <div className="mt-4 p-4 rounded-lg bg-muted font-mono text-xs overflow-x-auto whitespace-pre-wrap max-h-[200px] border border-destructive/20 text-destructive-foreground/80">
            {error.message}
          </div>
        )}
        <DialogFooter className="mt-6 flex gap-2">
          <Button variant="ghost" size="sm" onClick={handleCopy} className="text-xs">
            <Copy className="size-3.5 mr-2" /> Copy Logs
          </Button>
          <div className="flex-1" />
          <Button variant="outline" size="sm" onClick={onClear}>
            <X className="size-3.5 mr-2" /> Dismiss
          </Button>
          <Button size="sm" onClick={onRetry}>
            <RotateCcw className="size-3.5 mr-2" /> Retry Pipeline
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}