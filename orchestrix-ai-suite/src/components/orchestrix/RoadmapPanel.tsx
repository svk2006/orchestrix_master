import { BookMarked, AlertCircle, ArrowRight, Map, Lightbulb, ChevronRight } from "lucide-react";

export interface Roadmap {
  foundational_papers: string[];
  gap_areas: string[];
  next_queries: string[];
}

interface RoadmapPanelProps {
  roadmap: Roadmap | null;
  onQueryClick: (query: string) => void;
  isLoading?: boolean;
}

const RoadmapPanel = ({ roadmap, onQueryClick, isLoading }: RoadmapPanelProps) => {
  if (isLoading) {
    return (
      <div className="glass-card p-6 space-y-4 border border-violet-500/20 bg-violet-500/5">
        <div className="flex items-center gap-2 mb-4">
          <div className="h-2 w-2 rounded-full bg-violet-400 animate-pulse" />
          <span className="text-xs font-mono text-violet-400 tracking-wider uppercase">
            Generating Roadmap...
          </span>
        </div>
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="animate-shimmer rounded h-4"
            style={{ width: `${88 - i * 14}%`, animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    );
  }

  if (
    !roadmap ||
    (roadmap.foundational_papers.length === 0 &&
      roadmap.gap_areas.length === 0 &&
      roadmap.next_queries.length === 0)
  ) {
    return null;
  }

  return (
    <div className="glass-card p-6 animate-float-up space-y-5 border border-violet-500/20 bg-violet-500/[0.04]">
      {/* ── Header ──────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2.5">
        <div className="flex items-center justify-center h-7 w-7 rounded-lg bg-violet-500/15 border border-violet-500/30">
          <Map className="h-4 w-4 text-violet-400" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-violet-300 tracking-wider uppercase">
            Adaptive Research Roadmap
          </h3>
          <p className="text-[10px] font-mono text-muted-foreground mt-0.5">
            Generated from Analysis Agent trend data
          </p>
        </div>
      </div>

      {/* ── Foundational Papers ──────────────────────────────────────── */}
      {roadmap.foundational_papers.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 mb-2">
            <BookMarked className="h-3.5 w-3.5 text-primary shrink-0" />
            <span className="text-xs font-semibold text-primary tracking-wider uppercase">
              Foundational Papers
            </span>
            <span className="text-[9px] font-mono text-muted-foreground ml-1">
              — read these first
            </span>
          </div>
          <div className="space-y-2">
            {roadmap.foundational_papers.map((paper, i) => (
              <div
                key={i}
                className="flex items-start gap-2.5 p-2.5 rounded-lg bg-primary/5 border border-primary/15
                           hover:bg-primary/10 hover:border-primary/25 transition-colors duration-200"
              >
                <span className="flex items-center justify-center h-5 w-5 rounded-full bg-primary/20
                                 text-[10px] font-mono font-bold text-primary shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <p className="text-xs text-secondary-foreground/85 leading-relaxed">{paper}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Gap Areas ────────────────────────────────────────────────── */}
      {roadmap.gap_areas.length > 0 && (
        <div className="border-t border-border/30 pt-4 space-y-2">
          <div className="flex items-center gap-1.5 mb-2">
            <AlertCircle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
            <span className="text-xs font-semibold text-amber-400 tracking-wider uppercase">
              Research Gap Areas
            </span>
            <span className="text-[9px] font-mono text-muted-foreground ml-1">
              — unanswered questions
            </span>
          </div>
          <div className="space-y-1.5">
            {roadmap.gap_areas.map((gap, i) => (
              <div key={i} className="flex items-start gap-2">
                <Lightbulb className="h-3.5 w-3.5 text-amber-400/70 shrink-0 mt-0.5" />
                <p className="text-xs text-secondary-foreground/80 leading-relaxed">{gap}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Next Queries — Clickable Chips ───────────────────────────── */}
      {roadmap.next_queries.length > 0 && (
        <div className="border-t border-border/30 pt-4">
          <div className="flex items-center gap-1.5 mb-3">
            <ArrowRight className="h-3.5 w-3.5 text-green-400 shrink-0" />
            <span className="text-xs font-semibold text-green-400 tracking-wider uppercase">
              Recommended Next Searches
            </span>
            <span className="text-[9px] font-mono text-muted-foreground ml-1">
              — click to run instantly
            </span>
          </div>

          <div className="flex flex-col gap-2">
            {roadmap.next_queries.map((query, i) => (
              <button
                key={i}
                id={`roadmap-next-query-${i}`}
                onClick={() => onQueryClick(query)}
                className="
                  group flex items-center gap-2.5 w-full text-left
                  px-3.5 py-2.5 rounded-xl
                  border border-green-500/25 bg-green-500/5
                  hover:bg-green-500/15 hover:border-green-500/45
                  hover:shadow-[0_0_18px_hsl(142_70%_45%/0.15)]
                  active:scale-[0.98]
                  transition-all duration-200 cursor-pointer
                "
                aria-label={`Search for: ${query}`}
              >
                <ChevronRight
                  className="h-3.5 w-3.5 text-green-500/60 group-hover:text-green-400
                             group-hover:translate-x-0.5 transition-all duration-200 shrink-0"
                />
                <span className="text-xs font-mono text-green-300/85 group-hover:text-green-200 leading-snug">
                  {query}
                </span>
                <span
                  className="ml-auto px-1.5 py-0.5 rounded text-[9px] font-mono
                               bg-green-500/10 border border-green-500/20 text-green-400/70
                               group-hover:bg-green-500/20 group-hover:text-green-300
                               transition-colors duration-200 shrink-0"
                >
                  run →
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default RoadmapPanel;
