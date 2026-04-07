import { Bot, Search, Brain, FileText, CheckCircle2, Loader2, Zap } from "lucide-react";
import { Progress } from "@/components/ui/progress";

export type AgentStatus = "pending" | "active" | "completed";

export interface TraceStep {
  id: string;
  agent: string;
  action: string;
  status: AgentStatus;
  duration?: string;
  icon: "supervisor" | "discovery" | "analysis" | "synthesis" | "validation";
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
                  ? "bg-primary/10 border border-primary/30"
                  : "bg-secondary/50 border border-border"
              }`}>
                {isActive ? (
                  <Loader2 className="h-3.5 w-3.5 text-primary animate-spin" />
                ) : isCompleted ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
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
                <p className={`text-xs mt-0.5 transition-colors duration-300 ${
                  isActive ? "text-primary/70" : "text-muted-foreground"
                }`}>
                  {step.action}
                </p>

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
