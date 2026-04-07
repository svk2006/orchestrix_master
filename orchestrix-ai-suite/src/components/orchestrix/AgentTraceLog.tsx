import { Bot, Search, Brain, FileText, CheckCircle2, Loader2, Zap, Shuffle, GitMerge, Tag } from "lucide-react";
import { Progress } from "@/components/ui/progress";

export type AgentStatus = "pending" | "active" | "completed";

export interface TraceStep {
  id: string;
  agent: string;
  action: string;
  status: AgentStatus;
  duration?: string;
  icon: "supervisor" | "discovery" | "analysis" | "synthesis" | "validation" | "expansion";
}

interface AgentTraceLogProps {
  steps: TraceStep[];
}

const iconMap = {
  supervisor: Bot,
  discovery: Search,
  analysis: Brain,
  synthesis: FileText,
  validation: CheckCircle2,
  expansion: Shuffle,
};

/** Detect special Query Expansion log entries and extract their payload */
const parseTraceAction = (action: string): { type: "subquery"; index: number; text: string } | { type: "dedup"; raw: number; unique: number } | { type: "rerank"; count: number } | null => {
  // Sub-query chip
  const sqMatch = action.match(/Sub-query (\d+) → "(.+)"/);
  if (sqMatch) return { type: "subquery", index: parseInt(sqMatch[1], 10), text: sqMatch[2] };

  // Dedup stats
  const dedupMatch = action.match(/Merged (\d+) raw results → (\d+) unique papers/);
  if (dedupMatch) return { type: "dedup", raw: parseInt(dedupMatch[1], 10), unique: parseInt(dedupMatch[2], 10) };

  // Re-rank count
  const rerankMatch = action.match(/top (\d+) papers after smart re-ranking/);
  if (rerankMatch) return { type: "rerank", count: parseInt(rerankMatch[1], 10) };

  return null;
};

const AgentTraceLog = ({ steps }: AgentTraceLogProps) => {
  const completedCount = steps.filter((s) => s.status === "completed").length;
  const activeCount = steps.filter((s) => s.status === "active").length;
  const totalSteps = steps.length;
  const progressValue = ((completedCount + activeCount * 0.5) / totalSteps) * 100;
  const isRunning = activeCount > 0 || (completedCount > 0 && completedCount < totalSteps);
  const isDone = completedCount === totalSteps;

  return (
    <div className="glass-card p-5 h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-primary tracking-wider uppercase">Agent Trace Log</h3>
          {isRunning && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-[10px] font-mono text-primary">
              <Zap className="h-2.5 w-2.5" />
              Running
            </span>
          )}
          {isDone && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-accent/10 border border-accent/20 text-[10px] font-mono text-accent">
              <CheckCircle2 className="h-2.5 w-2.5" />
              Complete
            </span>
          )}
        </div>
        <span className="text-[10px] font-mono text-muted-foreground">
          {completedCount}/{totalSteps} steps
        </span>
      </div>

      {/* Progress Bar */}
      <div className="mb-4">
        <Progress
          value={progressValue}
          className="h-1.5 bg-secondary/50"
        />
      </div>

      {/* Steps */}
      <div className="flex-1 overflow-y-auto space-y-0 pr-1">
        {steps.map((step, i) => {
          const Icon = iconMap[step.icon];
          const isActive = step.status === "active";
          const isCompleted = step.status === "completed";
          const isPending = step.status === "pending";
          const parsed = parseTraceAction(step.action);

          return (
            <div
              key={step.id}
              className={`relative flex items-start gap-3 py-3 transition-all duration-300 ${
                isPending ? "opacity-30" : "animate-trace-enter"
              }`}
              style={{ animationDelay: `${i * 0.12}s` }}
            >
              {/* Timeline line */}
              {i < steps.length - 1 && (
                <div className={`absolute left-[15px] top-[38px] w-px h-[calc(100%-14px)] transition-colors duration-500 ${
                  isCompleted ? "bg-primary/30" : "bg-border"
                }`} />
              )}

              {/* Icon */}
              <div className={`relative z-10 flex items-center justify-center h-[30px] w-[30px] rounded-lg shrink-0 transition-all duration-500 ${
                isActive
                  ? "bg-primary/20 border border-primary/50 shadow-[0_0_16px_hsl(var(--cyan)/0.4)]"
                  : isCompleted
                  ? step.icon === "expansion"
                    ? "bg-violet-500/10 border border-violet-500/30"
                    : "bg-primary/10 border border-primary/30"
                  : "bg-secondary/50 border border-border"
              }`}>
                {isActive ? (
                  <Loader2 className="h-3.5 w-3.5 text-primary animate-spin" />
                ) : isCompleted ? (
                  step.icon === "expansion"
                    ? <Shuffle className="h-3.5 w-3.5 text-violet-400" />
                    : <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                ) : (
                  <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                )}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0 pt-0.5">
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-mono font-medium transition-colors duration-300 ${
                    isActive ? "text-primary" : isCompleted ? "text-foreground/90" : "text-muted-foreground"
                  }`}>
                    {step.agent}
                  </span>
                  {isActive && (
                    <span className="flex gap-0.5">
                      {[0, 1, 2].map((d) => (
                        <span
                          key={d}
                          className="h-1 w-1 rounded-full bg-primary"
                          style={{ animation: `typing-dot 1.4s ease-in-out ${d * 0.2}s infinite` }}
                        />
                      ))}
                    </span>
                  )}
                  {step.duration && isCompleted && (
                    <span className="text-[10px] font-mono text-muted-foreground ml-auto">{step.duration}</span>
                  )}
                </div>

                {/* Smart rendering for Query Expansion special entries */}
                {parsed?.type === "subquery" ? (
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <Tag className="h-3 w-3 text-violet-400 shrink-0" />
                    <span className="text-[10px] font-mono text-violet-300/80">Sub-query {parsed.index}</span>
                    <span
                      className="inline-block px-2 py-0.5 rounded-full border border-violet-500/30 bg-violet-500/10 text-[10px] font-mono text-violet-300 truncate max-w-[200px]"
                      title={parsed.text}
                    >
                      {parsed.text}
                    </span>
                  </div>
                ) : parsed?.type === "dedup" ? (
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <GitMerge className="h-3 w-3 text-amber-400 shrink-0" />
                    <span className="text-[10px] font-mono text-muted-foreground">
                      <span className="text-amber-300">{parsed.raw}</span> raw
                      {" → "}
                      <span className="text-green-400 font-semibold">{parsed.unique}</span> unique
                    </span>
                    <span className="ml-auto px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-[9px] font-mono text-amber-400">
                      deduped
                    </span>
                  </div>
                ) : parsed?.type === "rerank" ? (
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <Search className="h-3 w-3 text-green-400 shrink-0" />
                    <span className="text-[10px] font-mono text-muted-foreground">
                      Top <span className="text-green-400 font-semibold">{parsed.count}</span> papers by citation rank
                    </span>
                    <span className="ml-auto px-1.5 py-0.5 rounded bg-green-500/10 border border-green-500/20 text-[9px] font-mono text-green-400">
                      re-ranked
                    </span>
                  </div>
                ) : (
                  <p className={`text-xs mt-0.5 transition-colors duration-300 ${
                    isActive ? "text-primary/70" : "text-muted-foreground"
                  }`}>
                    {step.action}
                  </p>
                )}

                {/* Active step loading bar */}
                {isActive && (
                  <div className="mt-2 h-0.5 w-full rounded-full overflow-hidden bg-secondary/50">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-primary/60 via-primary to-primary/60"
                      style={{
                        backgroundSize: "200% 100%",
                        animation: "shimmer 1.5s linear infinite, progress-stripe 0.8s linear infinite",
                        width: "60%",
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AgentTraceLog;
