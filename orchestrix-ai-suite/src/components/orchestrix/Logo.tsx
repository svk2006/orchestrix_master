import { Activity } from "lucide-react";

const Logo = () => (
  <div className="flex items-center gap-2.5">
    <div className="relative flex items-center justify-center h-8 w-8 rounded-lg bg-primary/10 border border-primary/20 glow-cyan">
      <Activity className="h-4 w-4 text-primary" />
    </div>
    <span className="text-lg font-semibold tracking-tight text-gradient">Orchestrix</span>
  </div>
);

export default Logo;
