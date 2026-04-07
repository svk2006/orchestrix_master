import { ExternalLink, Copy, CheckCheck } from "lucide-react";
import { useState } from "react";

export interface Citation {
  id: number;
  authors: string;
  year: number;
  title: string;
  journal: string;
  doi?: string;
}

interface CitationsProps {
  citations: Citation[];
}

const CitationItem = ({ c }: { c: Citation }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const text = `${c.id}. ${c.title} (${c.year}). ${c.journal}.${c.doi ? " " + c.doi : ""}`;
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="group flex items-start gap-3 p-3 rounded-md bg-secondary/30 hover:bg-secondary/50 transition-colors duration-200">
      <span className="text-xs font-mono text-primary mt-0.5 shrink-0 font-bold">[{c.id}]</span>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-foreground/90 leading-relaxed font-medium">{c.title}</p>
        <p className="text-xs text-muted-foreground mt-1">
          {c.year}
          {c.journal && c.journal !== "Semantic Scholar" ? ` · ${c.journal}` : " · Semantic Scholar"}
        </p>
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
        <button
          onClick={handleCopy}
          className="p-1.5 rounded hover:bg-secondary/70 transition-colors"
          title="Copy citation"
          aria-label="Copy citation"
        >
          {copied
            ? <CheckCheck className="h-3.5 w-3.5 text-accent" />
            : <Copy className="h-3.5 w-3.5 text-muted-foreground" />
          }
        </button>
        {c.doi && (
          <a
            href={c.doi}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded hover:bg-secondary/70 transition-colors"
            title="Open source"
            aria-label="Open citation source"
          >
            <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
          </a>
        )}
      </div>
    </div>
  );
};

const Citations = ({ citations }: CitationsProps) => {
  if (!citations.length) return null;

  return (
    <div className="glass-card p-6 animate-float-up" style={{ animationDelay: "0.2s" }}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-primary tracking-wider uppercase">
          References
        </h3>
        <span className="text-[10px] font-mono text-muted-foreground">
          {citations.length} paper{citations.length !== 1 ? "s" : ""}
        </span>
      </div>
      <div className="space-y-2">
        {citations.map((c) => (
          <CitationItem key={c.id} c={c} />
        ))}
      </div>
    </div>
  );
};

export default Citations;
