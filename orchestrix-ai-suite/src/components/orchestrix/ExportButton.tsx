import { useState } from "react";
import { Download, Loader2, FileText } from "lucide-react";
import type { Citation } from "@/components/orchestrix/Citations";
import type { Roadmap } from "@/components/orchestrix/RoadmapPanel";

interface ExportButtonProps {
  query: string;
  report: string;
  citations: Citation[];
  analysisData: any;
  roadmap: Roadmap | null;
  disabled?: boolean;
}

/* ─── tiny helpers ─────────────────────────────────────── */
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const pill = (text: string, color = "#0e7490") =>
  `<span style="display:inline-block;padding:2px 10px;border-radius:999px;
  background:${color}22;border:1px solid ${color}55;color:${color};
  font-size:11px;font-family:'JetBrains Mono',monospace;margin:2px 3px 2px 0">${esc(text)}</span>`;

/* ─── build a self-contained HTML string for the PDF ───── */
function buildPdfHtml(props: ExportButtonProps): string {
  const { query, report, citations, analysisData, roadmap } = props;
  const now = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

  /* ── synthesis lines ── */
  const reportLines = report
    .split("\n")
    .map((line) => {
      if (line.startsWith("# "))
        return `<h2 style="font-size:15px;font-weight:700;margin:18px 0 6px;color:#0f172a">${esc(line.slice(2))}</h2>`;
      if (line.startsWith("## "))
        return `<h3 style="font-size:13px;font-weight:600;margin:14px 0 4px;color:#0e7490">${esc(line.slice(3))}</h3>`;
      if (line.startsWith("- ") || line.startsWith("• "))
        return `<div style="display:flex;gap:6px;margin:3px 0"><span style="color:#0e7490">›</span><span style="font-size:12px;color:#334155">${esc(line.slice(2))}</span></div>`;
      if (/^\d+\.\s/.test(line)) {
        const [n, ...rest] = line.split(/\.\s/, 2);
        return `<div style="display:flex;gap:6px;margin:3px 0"><span style="color:#0e7490;font-size:11px;min-width:16px">${n}.</span><span style="font-size:12px;color:#334155">${esc(rest.join(". "))}</span></div>`;
      }
      if (line.trim())
        return `<p style="font-size:12px;color:#334155;margin:4px 0;line-height:1.6">${esc(line)}</p>`;
      return `<div style="height:8px"></div>`;
    })
    .join("\n");

  /* ── analysis pills ── */
  const keywords: string[] = analysisData?.top_keywords ?? [];
  const trends: string[] = analysisData?.emerging_trends ?? [];
  const gaps: string[] = analysisData?.research_gaps ?? [];
  const thematic: string = analysisData?.thematic_summary ?? "";

  const keywordPills = keywords.map((k) => pill(k, "#0e7490")).join("");
  const trendPills = trends.map((t) => pill(t, "#0d9488")).join("");

  const gapItems = gaps
    .map((g) => `<li style="font-size:12px;color:#334155;margin:3px 0">${esc(g)}</li>`)
    .join("");

  /* ── citations ── */
  const citationItems = citations
    .map(
      (c) => `
      <div style="padding:10px;border:1px solid #e2e8f0;border-radius:8px;margin:6px 0;page-break-inside:avoid">
        <p style="font-size:12px;font-weight:600;color:#0f172a;margin:0 0 2px">${c.id}. ${esc(c.title)}</p>
        <p style="font-size:11px;color:#64748b;margin:0">${esc(c.authors)} (${c.year}) — ${esc(c.journal)}${c.doi ? ` · <a href="${esc(c.doi)}" style="color:#0e7490">${esc(c.doi)}</a>` : ""}</p>
      </div>`
    )
    .join("");

  /* ── roadmap ── */
  const foundational = (roadmap?.foundational_papers ?? [])
    .map(
      (p, i) => `
      <div style="display:flex;gap:8px;padding:8px;background:#f0f9ff;border:1px solid #bae6fd;
                  border-radius:8px;margin:5px 0;page-break-inside:avoid">
        <span style="background:#0e7490;color:#fff;border-radius:50%;width:20px;height:20px;
                     display:flex;align-items:center;justify-content:center;font-size:10px;
                     flex-shrink:0;font-weight:700">${i + 1}</span>
        <span style="font-size:12px;color:#0c4a6e">${esc(p)}</span>
      </div>`
    )
    .join("");

  const gapAreas = (roadmap?.gap_areas ?? [])
    .map(
      (g) => `<li style="font-size:12px;color:#92400e;margin:4px 0;padding-left:4px">${esc(g)}</li>`
    )
    .join("");

  const nextQueries = (roadmap?.next_queries ?? [])
    .map(
      (q) => `
      <div style="padding:8px 12px;background:#f0fdf4;border:1px solid #86efac;
                  border-radius:999px;margin:4px 0;font-size:11px;color:#166534;
                  font-family:'JetBrains Mono',monospace;page-break-inside:avoid">
        › ${esc(q)}
      </div>`
    )
    .join("");

  /* ── section wrapper helper ── */
  const section = (icon: string, title: string, subtitle: string, body: string, accent = "#0e7490") =>
    `<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;
                 padding:20px;margin:16px 0;page-break-inside:avoid;
                 border-left:4px solid ${accent}">
       <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px">
         <span style="font-size:18px">${icon}</span>
         <div>
           <h2 style="font-size:13px;font-weight:700;color:#0f172a;margin:0;
                      letter-spacing:.08em;text-transform:uppercase">${title}</h2>
           <p style="font-size:10px;color:#94a3b8;margin:0;font-family:monospace">${subtitle}</p>
         </div>
       </div>
       ${body}
     </div>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;700&family=JetBrains+Mono:wght@400;500&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Inter', system-ui, sans-serif; background: #f8fafc; color: #1e293b; }
    @media print {
      * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
      .no-break { page-break-inside: avoid; }
    }
  </style>
</head>
<body style="padding:0;margin:0">

  <!-- Cover strip -->
  <div style="background:linear-gradient(135deg,#0e7490,#0d9488);padding:32px 40px 28px;color:#fff">
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:20px">
      <div style="width:32px;height:32px;background:rgba(255,255,255,.2);border-radius:8px;
                  display:flex;align-items:center;justify-content:center;font-size:18px">⬡</div>
      <div>
        <div style="font-size:18px;font-weight:700;letter-spacing:.05em">ORCHESTRIX</div>
        <div style="font-size:10px;opacity:.7;font-family:monospace">Multi-Agent Research Intelligence Platform</div>
      </div>
      <div style="margin-left:auto;text-align:right;font-size:10px;opacity:.7">
        <div>Research Report</div>
        <div style="font-family:monospace">${esc(now)}</div>
      </div>
    </div>
    <div style="background:rgba(255,255,255,.12);border-radius:10px;padding:16px 20px">
      <div style="font-size:10px;text-transform:uppercase;letter-spacing:.1em;opacity:.7;margin-bottom:6px">Research Query</div>
      <div style="font-size:16px;font-weight:600;line-height:1.4">${esc(query)}</div>
    </div>
  </div>

  <div style="padding:24px 40px 40px">

    ${report ? section("📄", "Synthesis Report", "AI-generated research summary", reportLines) : ""}

    ${thematic || keywords.length || trends.length || gaps.length ? section(
      "📊",
      "Analysis Insights",
      "Extracted from retrieved papers",
      `${thematic ? `<p style="font-size:12px;color:#334155;margin-bottom:12px;line-height:1.6;padding:10px;background:#f8fafc;border-radius:8px">${esc(thematic)}</p>` : ""}
       ${keywords.length ? `<p style="font-size:10px;font-weight:600;color:#0e7490;text-transform:uppercase;letter-spacing:.08em;margin:10px 0 4px">Top Keywords</p><div>${keywordPills}</div>` : ""}
       ${trends.length ? `<p style="font-size:10px;font-weight:600;color:#0d9488;text-transform:uppercase;letter-spacing:.08em;margin:10px 0 4px">Emerging Trends</p><div>${trendPills}</div>` : ""}
       ${gaps.length ? `<p style="font-size:10px;font-weight:600;color:#d97706;text-transform:uppercase;letter-spacing:.08em;margin:10px 0 4px">Research Gaps (from Analysis Agent)</p><ul style="padding-left:18px">${gapItems}</ul>` : ""}`
    ) : ""}

    ${citations.length ? section(
      "📚",
      "Citations",
      `${citations.length} references`,
      citationItems,
      "#0d9488"
    ) : ""}

    ${roadmap && (roadmap.foundational_papers.length || roadmap.gap_areas.length || roadmap.next_queries.length)
      ? section(
          "🗺️",
          "Adaptive Research Roadmap",
          "Generated by Roadmap Agent — based on Analysis Agent trend data",
          `${roadmap.foundational_papers.length ? `
            <p style="font-size:10px;font-weight:600;color:#0e7490;text-transform:uppercase;
                       letter-spacing:.08em;margin:0 0 8px">Foundational Papers</p>
            ${foundational}` : ""}
           ${roadmap.gap_areas.length ? `
            <p style="font-size:10px;font-weight:600;color:#b45309;text-transform:uppercase;
                       letter-spacing:.08em;margin:14px 0 6px">Research Gap Areas</p>
            <ul style="padding-left:18px">${gapAreas}</ul>` : ""}
           ${roadmap.next_queries.length ? `
            <p style="font-size:10px;font-weight:600;color:#166534;text-transform:uppercase;
                       letter-spacing:.08em;margin:14px 0 6px">Recommended Next Searches</p>
            ${nextQueries}` : ""}`,
          "#7c3aed"
        )
      : ""}

    <!-- Footer -->
    <div style="text-align:center;margin-top:32px;padding-top:16px;border-top:1px solid #e2e8f0">
      <p style="font-size:10px;color:#94a3b8;font-family:monospace">
        Generated by Orchestrix · 7-Agent LangGraph Pipeline · ${esc(now)}
      </p>
    </div>
  </div>
</body>
</html>`;
}

/* ─── Component ─────────────────────────────────────────── */
const ExportButton = ({
  query,
  report,
  citations,
  analysisData,
  roadmap,
  disabled,
}: ExportButtonProps) => {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    if (isExporting || disabled) return;
    setIsExporting(true);

    let iframe: HTMLIFrameElement | null = null;

    try {
      // @ts-ignore — dynamic import, types incomplete
      const html2pdf = (await import("html2pdf.js")).default;

      const htmlContent = buildPdfHtml({ query, report, citations, analysisData, roadmap });

      // ── Write to a Blob URL so fonts and relative URLs resolve correctly ──
      const blob = new Blob([htmlContent], { type: "text/html;charset=utf-8" });
      const blobUrl = URL.createObjectURL(blob);

      // ── Create a real iframe IN the viewport (html2canvas requires it) ──
      iframe = document.createElement("iframe");
      iframe.style.cssText = [
        "position:fixed",
        "top:0",
        "left:0",
        "width:794px",        // A4 width at ~96 dpi
        "height:1123px",      // A4 height
        "border:none",
        "opacity:0.001",      // nearly invisible but fully rendered by browser
        "pointer-events:none",
        "z-index:-9999",
        "background:#f8fafc",
      ].join(";");

      document.body.appendChild(iframe);
      iframe.src = blobUrl;

      // ── Wait for the iframe + fonts to fully load ──
      await new Promise<void>((resolve) => {
        iframe!.onload = () => {
          // Extra tick to let fonts/layout settle
          setTimeout(resolve, 800);
        };
        // Safety timeout
        setTimeout(resolve, 4000);
      });

      const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
      if (!iframeDoc || !iframeDoc.body) throw new Error("iframe document not accessible");

      const filename = `orchestrix-report-${query
        .slice(0, 40)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "")}-${Date.now()}.pdf`;

      await html2pdf()
        .set({
          margin: [0, 0, 0, 0],
          filename,
          image: { type: "jpeg", quality: 0.97 },
          html2canvas: {
            scale: 2,
            useCORS: true,
            allowTaint: true,
            backgroundColor: "#f8fafc",
            logging: false,
            // Target the iframe's document so html2canvas sees rendered content
            windowWidth: 794,
          },
          jsPDF: {
            unit: "mm",
            format: "a4",
            orientation: "portrait",
          },
          pagebreak: {
            mode: ["avoid-all", "css", "legacy"],
            avoid: [".no-break", "p", "li"],
          },
        } as any)
        .from(iframeDoc.body)
        .save();

      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error("PDF export failed:", err);
    } finally {
      if (iframe && iframe.parentNode) iframe.parentNode.removeChild(iframe);
      setIsExporting(false);
    }
  };

  const isDisabled = disabled || isExporting || !query || !report;

  return (
    <button
      id="export-pdf-button"
      onClick={handleExport}
      disabled={isDisabled}
      title={
        isDisabled && !isExporting
          ? "Run a research query first"
          : "Export full session as PDF"
      }
      className={`
        group relative flex items-center gap-2 px-3.5 py-1.5 rounded-lg
        font-mono text-[11px] font-medium tracking-wide
        transition-all duration-200 select-none
        ${isDisabled
          ? "opacity-30 cursor-not-allowed bg-secondary/40 border border-border text-muted-foreground"
          : `cursor-pointer border
             bg-gradient-to-r from-violet-600/90 to-indigo-600/90
             hover:from-violet-500 hover:to-indigo-500
             border-violet-500/40 hover:border-violet-400/60
             text-white shadow-[0_0_16px_hsl(262_83%_58%/0.25)]
             hover:shadow-[0_0_24px_hsl(262_83%_58%/0.4)]
             hover:scale-[1.03] active:scale-[0.98]`
        }
      `}
      aria-label="Export research session as PDF"
    >
      {isExporting ? (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          <span>Exporting…</span>
        </>
      ) : (
        <>
          <Download className="h-3.5 w-3.5 group-hover:animate-bounce" />
          <span>Export PDF</span>
          {!isDisabled && (
            <FileText className="h-3 w-3 opacity-60" />
          )}
        </>
      )}
    </button>
  );
};

export default ExportButton;
