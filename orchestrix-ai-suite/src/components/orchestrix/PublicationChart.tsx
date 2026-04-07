import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from "recharts";
import { useState } from "react";

interface DataPoint {
  year: string;
  publications: number;
  citations: number;
}

interface PublicationChartProps {
  data: DataPoint[];
  isLoading: boolean;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card p-3 text-xs space-y-1">
      <p className="font-semibold text-foreground">{label}</p>
      {payload.map((p: any) => (
        <p key={p.dataKey} style={{ color: p.color }}>
          {p.dataKey === "publications" ? "Papers" : "Citations"}: {p.value.toLocaleString()}
        </p>
      ))}
    </div>
  );
};

const PublicationChart = ({ data, isLoading }: PublicationChartProps) => {
  const [chartType, setChartType] = useState<"bar" | "area">("area");

  return (
    <div className="glass-card p-5 h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-primary tracking-wider uppercase">Publication Trends</h3>
        <div className="flex gap-1 p-0.5 rounded-md bg-secondary/50">
          {(["area", "bar"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setChartType(t)}
              className={`px-3 py-1 text-xs rounded transition-all duration-200 capitalize ${chartType === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="flex gap-1 items-end">
            {[...Array(7)].map((_, i) => (
              <div
                key={i}
                className="w-6 bg-primary/20 rounded-t animate-pulse-glow"
                style={{ height: `${30 + (i % 3) * 20 + 20}px`, animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </div>
        </div>
      ) : data.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center opacity-40 gap-2">
          <div className="flex gap-1 items-end">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="w-5 bg-primary/10 rounded-t" style={{ height: `${20 + i * 8}px` }} />
            ))}
          </div>
          <p className="text-xs text-muted-foreground font-mono">Submit a query to see publication trends</p>
        </div>
      ) : (
        <div className="flex-1 min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === "area" ? (
              <AreaChart data={data} margin={{ top: 5, right: 5, bottom: 0, left: -15 }}>
                <defs>
                  <linearGradient id="pubGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(185, 72%, 48%)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(185, 72%, 48%)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="citGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(172, 60%, 42%)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(172, 60%, 42%)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 15%, 18%)" />
                <XAxis dataKey="year" tick={{ fontSize: 11, fill: "hsl(215, 15%, 55%)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "hsl(215, 15%, 55%)" }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="publications" name="Papers" stroke="hsl(185, 72%, 48%)" fill="url(#pubGrad)" strokeWidth={2} dot={{ fill: "hsl(185, 72%, 48%)", r: 3 }} />
              </AreaChart>
            ) : (
              <BarChart data={data} margin={{ top: 5, right: 5, bottom: 0, left: -15 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 15%, 18%)" />
                <XAxis dataKey="year" tick={{ fontSize: 11, fill: "hsl(215, 15%, 55%)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "hsl(215, 15%, 55%)" }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="publications" name="Papers" fill="hsl(185, 72%, 48%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export default PublicationChart;
