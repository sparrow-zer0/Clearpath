import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCurrency } from "../../lib/debt";

interface Props {
  data: { month: number; balance: number }[];
}

export function PayoffTimelineChart({ data }: Props) {
  // Sample to ~24 points for clarity
  const step = Math.max(1, Math.floor(data.length / 24));
  const sampled = data.filter((_, i) => i % step === 0 || i === data.length - 1);

  return (
    <article
      aria-labelledby="timeline-heading"
      className="rounded-2xl border border-border bg-card p-6 shadow-soft"
    >
      <header className="mb-4 flex items-baseline justify-between">
        <div>
          <h3 id="timeline-heading" className="text-base font-semibold text-foreground">
            Payoff timeline
          </h3>
          <p className="text-sm text-muted-foreground">Projected balance to zero</p>
        </div>
      </header>
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={sampled} margin={{ top: 8, right: 8, left: 16, bottom: 0 }}>
            <defs>
              <linearGradient id="payoffFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.5} />
                <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="hsl(var(--border)/0.5)" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="month"
              tickFormatter={(m) => `${m}mo`}
              tick={{ fill: "hsl(var(--foreground)/0.7)", fontSize: 11, fontWeight: 500 }}
              tickLine={false}
              axisLine={false}
              dy={10}
            />
            <YAxis
              tickFormatter={(v) => formatCurrency(v)}
              tick={{ fill: "hsl(var(--foreground)/0.7)", fontSize: 11, fontWeight: 500 }}
              tickLine={false}
              axisLine={false}
              width={64}
            />
            <Tooltip
              contentStyle={{
                background: "hsl(var(--popover))",
                border: "1px solid hsl(var(--border))",
                borderRadius: 12,
                fontSize: 12,
                color: "hsl(var(--popover-foreground))",
              }}
              formatter={(v: number) => [formatCurrency(v), "Balance"]}
              labelFormatter={(m) => `Month ${m}`}
            />
            <Area
              type="monotone"
              dataKey="balance"
              stroke="hsl(var(--primary))"
              strokeWidth={2.5}
              fill="url(#payoffFill)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </article>
  );
}
