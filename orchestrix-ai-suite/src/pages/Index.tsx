import { useState, useEffect, useCallback } from "react";
import Logo from "@/components/orchestrix/Logo";
import ThemeToggle from "@/components/orchestrix/ThemeToggle";
import ChatInput from "@/components/orchestrix/ChatInput";
import SynthesisReport from "@/components/orchestrix/SynthesisReport";
import Citations from "@/components/orchestrix/Citations";
import type { Citation } from "@/components/orchestrix/Citations";
import DivergingAlert from "@/components/orchestrix/DivergingAlert";
import PublicationChart from "@/components/orchestrix/PublicationChart";
import AgentTraceLog from "@/components/orchestrix/AgentTraceLog";
import type { TraceStep, AgentStatus } from "@/components/orchestrix/AgentTraceLog";
import RoadmapPanel from "@/components/orchestrix/RoadmapPanel";
import type { Roadmap } from "@/components/orchestrix/RoadmapPanel";
import ExportButton from "@/components/orchestrix/ExportButton";

const BACKEND_URL = typeof window !== "undefined" && window.location.hostname === "localhost" 
  ? "http://localhost:8000" 
  : "";

const initialTraceSteps: TraceStep[] = [
  { id: "1", agent: "Supervisor", action: "Routing query to specialized agents...", status: "pending", icon: "supervisor" },
  { id: "2", agent: "Query Expansion", action: "Generating semantically related sub-queries via Grok...", status: "pending", icon: "expansion" },
  { id: "3", agent: "Discovery Agent", action: "Searching arXiv DB across all query variants...", status: "pending", icon: "discovery" },
  { id: "4", agent: "Analysis Agent", action: "Extracting trends, methods, and citation networks...", status: "pending", icon: "analysis" },
  { id: "5", agent: "Roadmap Agent", action: "Building adaptive research roadmap from trend data...", status: "pending", icon: "expansion" },
  { id: "6", agent: "Citation Agent", action: "Formatting APA citations...", status: "pending", icon: "validation" },
  { id: "7", agent: "Synthesis Agent", action: "Generating structured research report...", status: "pending", icon: "synthesis" },
];

interface ChartDataPoint {
  year: string;
  publications: number;
  citations: number;
}

/**
 * Map execution_log entries returned by backend into TraceStep[].
 * After the pipeline finishes every logged step is "completed".
 */
const parseExecutionLog = (logs: Array<{ step: string; status: string; timestamp: string }>): TraceStep[] => {
  const agentKeys = ["Supervisor", "Query Expansion", "Roadmap", "Discovery", "Analysis", "Citation", "Synthesis"] as const;
  const agentIcons: Record<string, TraceStep["icon"]> = {
    Supervisor: "supervisor",
    "Query Expansion": "expansion",
    Roadmap: "expansion",
    Discovery: "discovery",
    Analysis: "analysis",
    Citation: "validation",
    Synthesis: "synthesis",
  };

  // Track which agents appeared in the log
  const seenAgents = new Set<string>();
  // Also collect all sub-query / dedup / rerank log entries for inline display
  const expansionDetails: Array<{ step: string; status: string; timestamp: string }> = [];

  for (const log of logs) {
    const key = agentKeys.find((k) => log.step.includes(k));
    if (key) {
      seenAgents.add(key);
      // Collect detailed expansion trace entries
      if (
        log.step.includes("Sub-query") ||
        log.step.includes("raw results") ||
        log.step.includes("smart re-ranking")
      ) {
        expansionDetails.push(log);
      }
    }
  }

  const baseSteps = initialTraceSteps.map((init) => {
    const agentKey = agentKeys.find((k) => init.agent.includes(k) || init.agent === k);
    if (agentKey && seenAgents.has(agentKey)) {
      // Find the last log entry for this agent to get its most informative action text
      const agentLogs = logs.filter((l) => l.step.includes(agentKey));
      const lastLog = agentLogs[agentLogs.length - 1];
      return {
        ...init,
        action: lastLog?.step ?? init.action,
        status: "completed" as AgentStatus,
      };
    }
    return init;
  });

  // Inject expansion detail rows (sub-query chips, dedup, rerank) right after
  // the Query Expansion base step
  if (expansionDetails.length === 0) return baseSteps;

  const expansionIdx = baseSteps.findIndex((s) => s.agent === "Query Expansion");
  if (expansionIdx === -1) return baseSteps;

  const detailSteps: TraceStep[] = expansionDetails.map((log, i) => ({
    id: `expansion-detail-${i}`,
    agent: "Query Expansion",
    action: log.step,
    status: "completed" as AgentStatus,
    icon: "expansion" as TraceStep["icon"],
  }));

  return [
    ...baseSteps.slice(0, expansionIdx + 1),
    ...detailSteps,
    ...baseSteps.slice(expansionIdx + 1),
  ];
};

/**
 * Parse citations from the plain-text string the backend actually returns.
 * Format: "1. Title (year). Semantic Scholar. https://...\n2. ..."
 * Also handles JSON array fallback.
 */
const parseCitationsFromString = (citationsStr: string): Citation[] => {
  if (!citationsStr) return [];

  // Try JSON first (future-proof)
  try {
    const parsed = JSON.parse(citationsStr);
    if (Array.isArray(parsed)) {
      return parsed.map((c: any, idx: number) => ({
        id: idx + 1,
        authors: c.authors || "Unknown",
        year: c.year || new Date().getFullYear(),
        title: c.title || "Untitled",
        journal: c.journal || c.venue || "Semantic Scholar",
        doi: c.doi || c.url,
      }));
    }
  } catch (_) { /* not JSON */ }

  // Parse plain-text numbered list: "1. Title (year). Source. URL [Highly cited: N]"
  const lines = citationsStr.split("\n").filter((l) => l.trim());
  const citations: Citation[] = [];

  for (const line of lines) {
    // Match: "1. Title text (year). Rest of string"
    const match = line.match(/^(\d+)\.\s+(.+?)\s+\((\d{4}|n\.d\.)\)\.\s+(.*?)(?:\s+\[.*?\])?\s*$/);
    if (match) {
      const id = parseInt(match[1], 10);
      const title = match[2].trim();
      const year = match[3] === "n.d." ? new Date().getFullYear() : parseInt(match[3], 10);
      const rest = match[4].trim();

      const urlMatch = rest.match(/(https?:\/\/\S+)/);
      const doi = urlMatch ? urlMatch[1] : undefined;
      const journal = rest.replace(/(https?:\/\/\S+)/g, "").replace(/\s+/g, " ").trim() || "Semantic Scholar";

      citations.push({ id, authors: "Semantic Scholar", year, title, journal, doi });
    }
  }

  return citations;
};

/**
 * Convert papers_per_year (what backend actually sends) → chart data points.
 * Also handles legacy shapes.
 */
const extractChartDataFromAnalysis = (analysisData: any): ChartDataPoint[] => {
  if (!analysisData) return [];

  // PRIMARY: backend returns { papers_per_year: { "2020": 3, "2021": 5 } }
  if (analysisData.papers_per_year && typeof analysisData.papers_per_year === "object") {
    return Object.entries(analysisData.papers_per_year)
      .map(([year, count]) => ({
        year: String(year),
        publications: Number(count) || 0,
        citations: 0,
      }))
      .sort((a, b) => parseInt(a.year) - parseInt(b.year));
  }

  // Legacy: temporal_trends
  if (analysisData.temporal_trends) {
    return Object.entries(analysisData.temporal_trends).map(([year, data]: any) => ({
      year: String(year),
      publications: data.publications || 0,
      citations: data.citations || 0,
    }));
  }

  // Legacy: by_year
  if (analysisData.by_year) {
    return Object.entries(analysisData.by_year).map(([year, data]: any) => ({
      year: String(year),
      publications: data.count || data.publications || 0,
      citations: data.citations || 0,
    }));
  }

  return [];
};

const Index = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [hasResult, setHasResult] = useState(false);
  const [report, setReport] = useState("");
  const [analysisData, setAnalysisData] = useState<any>(null);
  const [citations, setCitations] = useState<Citation[]>([]);
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [showAlert, setShowAlert] = useState(false);
  const [traceSteps, setTraceSteps] = useState<TraceStep[]>(initialTraceSteps);
  const [chartLoading, setChartLoading] = useState(false);
  const [contradictions, setContradictions] = useState("");
  const [error, setError] = useState("");
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null);
  // Tracks the last submitted query for the PDF export
  const [currentQuery, setCurrentQuery] = useState("");

  // Simulate step-by-step activation while the backend is working
  useEffect(() => {
    if (!isLoading) return;

    // Approx cumulative time each agent *starts* (ms) — now 7 steps
    const delays = [300, 1500, 4000, 8000, 14000, 18000, 23000];
    const timers: ReturnType<typeof setTimeout>[] = [];

    delays.forEach((delay, idx) => {
      const t = setTimeout(() => {
        setTraceSteps((prev) =>
          prev.map((step, i) => {
            if (i < idx) return { ...step, status: "completed" as AgentStatus };
            if (i === idx) return { ...step, status: "active" as AgentStatus };
            return step;
          })
        );
      }, delay);
      timers.push(t);
    });

    return () => timers.forEach(clearTimeout);
  }, [isLoading]);

  const handleResearchSubmit = useCallback(async (query: string) => {
    setIsLoading(true);
    setHasResult(false);
    setReport("");
    setAnalysisData(null);
    setCitations([]);
    setChartData([]);
    setShowAlert(false);
    setError("");
    setChartLoading(true);
    setContradictions("");
    setRoadmap(null);
    setCurrentQuery(query);   // capture for PDF export
    setTraceSteps(initialTraceSteps.map((s) => ({ ...s, status: "pending" as AgentStatus })));

    try {
      const response = await fetch(`/api/research`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Research request failed");
      }

      const data = await response.json();

      // Update trace steps — mark everything as completed using real logs
      if (data.execution_log && data.execution_log.length > 0) {
        setTraceSteps(parseExecutionLog(data.execution_log));
      } else {
        setTraceSteps(initialTraceSteps.map((s) => ({ ...s, status: "completed" as AgentStatus })));
      }

      // Extract and display chart data from papers_per_year
      const extractedChartData = extractChartDataFromAnalysis(data.analysis_data);
      setChartData(extractedChartData);

      // Parse and display citations from plain-text string
      const parsedCitations = parseCitationsFromString(data.citations);
      setCitations(parsedCitations);

      // Set report & analysis data
      setReport(data.synthesis_report || "No synthesis report generated");
      setAnalysisData(data.analysis_data || null);

      // Set roadmap from roadmap agent
      if (data.roadmap && typeof data.roadmap === "object") {
        setRoadmap(data.roadmap as Roadmap);
      }

      // Show contradiction alert if detected
      if (data.contradictions_detected) {
        setShowAlert(true);
        setContradictions(
          "Contradicting findings detected during synthesis. Please review the citations and analysis for conflicting information."
        );
      }

      setHasResult(true);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "An error occurred";
      setError(errorMsg);
      setTraceSteps(initialTraceSteps.map((s) => ({ ...s, status: "completed" as AgentStatus })));
      console.error("Research error:", err);
    } finally {
      setIsLoading(false);
      setChartLoading(false);
    }
  }, []);

  // Triggers a new full-pipeline search from a roadmap chip click.
  // Defined after handleResearchSubmit so the reference is valid.
  const handleRoadmapQueryClick = useCallback((query: string) => {
    if (!isLoading) {
      handleResearchSubmit(query);
    }
  }, [isLoading, handleResearchSubmit]);

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-3 border-b border-border/50 shrink-0">
        <Logo />
        <div className="flex items-center gap-3">
          {/* Export PDF — visible as soon as a result is ready */}
          <ExportButton
            query={currentQuery}
            report={report}
            citations={citations}
            analysisData={analysisData}
            roadmap={roadmap}
            disabled={!hasResult || isLoading}
          />

          <div className="h-4 w-px bg-border/60" />

          <div className="h-2 w-2 rounded-full bg-accent animate-pulse" />
          <span className="text-xs font-mono text-muted-foreground">7 agents online</span>
          <ThemeToggle />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* Left Panel */}
        <section className="w-full lg:w-1/2 flex flex-col border-r border-border/50 min-h-0" aria-label="Interaction Zone">
          <div className="p-5 shrink-0">
            <ChatInput onSubmit={handleResearchSubmit} isLoading={isLoading} />
          </div>

          <div className="flex-1 overflow-y-auto px-5 pb-5 space-y-4">
            {!hasResult && !isLoading && !error && (
              <div className="flex flex-col items-center justify-center h-full text-center opacity-60">
                <p className="text-sm text-muted-foreground max-w-xs">
                  Enter a research query to activate the multi-agent intelligence pipeline.
                </p>
              </div>
            )}

            {error && (
              <div className="glass-card p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
                <p className="text-sm text-red-500">Error: {error}</p>
              </div>
            )}

            {contradictions && (
              <DivergingAlert
                visible={showAlert}
                message={contradictions}
              />
            )}
            <SynthesisReport content={report} isLoading={isLoading} analysisData={analysisData} />
            <Citations citations={citations} />

            {/* Adaptive Research Roadmap */}
            <RoadmapPanel
              roadmap={roadmap}
              onQueryClick={handleRoadmapQueryClick}
              isLoading={isLoading && !roadmap}
            />
          </div>
        </section>

        {/* Right Panel */}
        <section className="w-full lg:w-1/2 flex flex-col min-h-0" aria-label="Intelligence Zone">
          <div className="h-1/2 p-5 pb-2.5 min-h-0">
            <PublicationChart data={chartData} isLoading={chartLoading && isLoading} />
          </div>
          <div className="h-1/2 p-5 pt-2.5 min-h-0">
            <AgentTraceLog steps={traceSteps} />
          </div>
        </section>
      </main>
    </div>
  );
};

export default Index;
