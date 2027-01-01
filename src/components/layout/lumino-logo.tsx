import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface LuminoLogoProps {
  compact?: boolean;
  className?: string;
}

export function LuminoLogo({ compact = false, className }: LuminoLogoProps) {
  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 shadow-lg shadow-indigo-500/30">
        <Sparkles className="h-5 w-5 text-white" />
        <div className="absolute inset-0 rounded-xl ring-1 ring-inset ring-white/25" />
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="text-base font-bold tracking-tight text-white">
            LUMINO <span className="text-cyan-400">POS</span>
          </span>
          <span className="mt-0.5 text-[10px] font-medium uppercase tracking-widest text-slate-400">
            Smart Retail Cloud
          </span>
        </div>
      )}
    </div>
  );
}
