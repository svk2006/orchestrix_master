import { AlertTriangle, BookOpen, TrendingUp, Lightbulb, HelpCircle } from "lucide-react";

interface SynthesisReportProps {
  content: string;
  isLoading: boolean;
  analysisData?: any;
}

/**
 * Renders a line of synthesis text with markdown-like formatting.
 */
const RenderLine = ({ line, idx }: { line: string; idx: number }) => {
  // [CONTRADICTION] flag — styled as a warning badge
  if (line.includes("[CONTRADICTION]")) {
    const cleaned = line.replace("[CONTRADICTION]", "").trim();
    return (
      <div key={idx} className="flex items-start gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/30 mb-3">
        <AlertTriangle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
        <p className="text-sm text-red-300 leading-relaxed">{cleaned || "Contradictions detected in the literature."}</p>
      </div>
    );
  }
  // ## Heading
  if (line.startsWith("## ")) {
    return <h4 key={idx} className="text-sm font-semibold text-foreground mt-5 mb-2 flex items-center gap-1.5"><BookOpen className="h-3.5 w-3.5 text-primary" />{line.slice(3)}</h4>;
  }
  // # Heading
  if (line.startsWith("# ")) {
    return <h3 key={idx} className="text-base font-bold text-foreground mt-5 mb-2">{line.slice(2)}</h3>;
  }
  // **Bold line**
  if (/^\*\*(.+)\*\*$/.test(line.trim())) {
    return <p key={idx} className="font-semibold text-foreground/90 mt-3 mb-1">{line.trim().slice(2, -2)}</p>;
  }
  // Inline bold within text: replace **foo** with <strong>foo</strong>
  if (line.includes("**")) {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <p key={idx} className="text-sm text-secondary-foreground/80 leading-relaxed">
        {parts.map((part, i) =>
          part.startsWith("**") && part.endsWith("**")
            ? <strong key={i} className="font-semibold text-foreground/90">{part.slice(2, -2)}</strong>
            : part
        )}
      </p>
    );
  }
  // Bullet list
  if (line.startsWith("- ") || line.startsWith("• ")) {
    return (
      <div key={idx} className="flex gap-2 text-secondary-foreground/80 py-0.5">
        <span className="text-primary mt-1 shrink-0">›</span>
        <span className="text-sm leading-relaxed">{line.slice(2)}</span>
      </div>
    );
  }
  // Numbered list
  if (/^\d+\.\s/.test(line.trim())) {
    const num = line.match(/^(\d+)\./)?.[1];
    return (
      <div key={idx} className="flex gap-2 text-secondary-foreground/80 py-0.5">
        <span className="text-primary font-mono text-xs mt-1 shrink-0 w-4">{num}.</span>
        <span className="text-sm leading-relaxed">{line.replace(/^\d+\.\s/, "")}</span>
      </div>
    );
  }
  // Non-empty paragraph
  if (line.trim()) {
    return (
      <p key={idx} className="text-sm text-secondary-foreground/80 leading-relaxed">
        {line}
      </p>
    );
  }
  // Spacer
  return <div key={idx} className="h-2" />;
};

const SynthesisReport = ({ content, isLoading, analysisData }: SynthesisReportProps) => {
  if (isLoading) {
    return (
      <div className="glass-card p-6 space-y-4">
        <div className="flex items-center gap-2 mb-4">
          <div className="h-2 w-2 rounded-full bg-primary animate-pulse-glow" />
          <span className="text-xs font-mono text-primary tracking-wider uppercase">Synthesizing Report</span>
        </div>
        {[...Array(5)].map((_, i) => (
          <div key={i} className="animate-shimmer rounded h-4" style={{ width: `${85 - i * 12}%`, animationDelay: `${i * 0.15}s` }} />
        ))}
      </div>
    );
  }

  if (!content) return null;

  const hasContradiction = content.includes("[CONTRADICTION]");
  const lines = content.split("\n");

  // Pull out themes/gaps from analysisData if available
  const emergingTrends: string[] = analysisData?.emerging_trends ?? [];
  const researchGaps: string[] = analysisData?.research_gaps ?? [];
  const thematicSummary: string = analysisData?.thematic_summary ?? "";

  return (
    <div className="glass-card p-6 animate-float-up space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-primary tracking-wider uppercase">Synthesis Report</h3>
        {hasContradiction && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-500/15 border border-red-500/30 text-[10px] font-mono text-red-400">
            <AlertTriangle className="h-3 w-3" />
            Contradictions Found
          </span>
        )}
      </div>

      {/* Main synthesis text */}
      <div className="prose prose-invert prose-sm max-w-none space-y-1">
        {lines.map((line, i) => (
          <RenderLine key={i} line={line} idx={i} />
        ))}
      </div>

      {/* Thematic Summary pill (from analysis agent) */}
      {thematicSummary && (
        <div className="border-t border-border/30 pt-4 mt-4">
          <div className="flex items-start gap-2">
            <BookOpen className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-primary mb-1 uppercase tracking-wider">Thematic Summary</p>
              <p className="text-sm text-secondary-foreground/80 leading-relaxed">{thematicSummary}</p>
            </div>
          </div>
        </div>
      )}

      {/* Emerging Trends */}
      {emergingTrends.length > 0 && (
        <div className="border-t border-border/30 pt-4">
          <div className="flex items-start gap-2">
            <TrendingUp className="h-4 w-4 text-accent shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-xs font-semibold text-accent mb-2 uppercase tracking-wider">Emerging Trends</p>
              <div className="flex flex-wrap gap-2">
                {emergingTrends.map((t, i) => (
                  <span key={i} className="px-2.5 py-1 rounded-full text-xs bg-accent/10 border border-accent/25 text-accent/90">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Research Gaps */}
      {researchGaps.length > 0 && (
        <div className="border-t border-border/30 pt-4">
          <div className="flex items-start gap-2">
            <Lightbulb className="h-4 w-4 text-yellow-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-xs font-semibold text-yellow-400 mb-2 uppercase tracking-wider">Research Gaps</p>
              <div className="space-y-1.5">
                {researchGaps.map((g, i) => (
                  <div key={i} className="flex gap-2 text-secondary-foreground/80">
                    <span className="text-yellow-400 mt-1 shrink-0">›</span>
                    <span className="text-xs leading-relaxed">{g}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SynthesisReport;
