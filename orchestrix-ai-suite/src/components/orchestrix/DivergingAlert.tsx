import { AlertTriangle } from "lucide-react";

interface DivergingAlertProps {
  message: string;
  visible: boolean;
}

const DivergingAlert = ({ message, visible }: DivergingAlertProps) => {
  if (!visible) return null;

  return (
    <div className="animate-float-up relative overflow-hidden rounded-lg border border-amber-alert/30 p-4"
      style={{
        background: "linear-gradient(135deg, hsl(0 72% 55% / 0.08), hsl(38 92% 55% / 0.08))",
        backdropFilter: "blur(16px)",
        boxShadow: "0 0 30px hsl(38 92% 55% / 0.15), inset 0 1px 0 hsl(38 92% 55% / 0.1)",
      }}
    >
      <div className="absolute inset-0 animate-shimmer opacity-30" style={{ background: "linear-gradient(90deg, transparent, hsl(38 92% 55% / 0.1), transparent)", backgroundSize: "200% 100%" }} />
      <div className="relative flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-amber-alert shrink-0 animate-pulse-glow" />
        <div>
          <h4 className="text-sm font-semibold text-amber-alert">Diverging Consensus Alert</h4>
          <p className="text-xs text-foreground/70 mt-1 leading-relaxed">{message}</p>
        </div>
      </div>
    </div>
  );
};

export default DivergingAlert;
