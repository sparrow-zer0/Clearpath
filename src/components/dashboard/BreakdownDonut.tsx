import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatCurrency, Creditor } from "../../lib/debt";

interface Props {
  title: string;
  subtitle: string;
  data: { name: string; value: number }[];
  total: number;
}

const COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))", "hsl(var(--muted-foreground))"];

export function BreakdownDonut({ title, subtitle, data, total }: Props) {
  return (
    <article className="rounded-2xl border border-border bg-card p-6 shadow-soft hover:shadow-card transition-shadow">
      <header className="mb-6">
        <h3 className="text-base font-semibold text-foreground tracking-tight">{title}</h3>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </header>
      <div className="flex flex-col items-center gap-8">
        <div className="relative h-56 w-56 shrink-0 lg:h-64 lg:w-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                innerRadius="65%"
                outerRadius="95%"
                paddingAngle={3}
                stroke="hsl(var(--card))"
                strokeWidth={3}
              >
                {data.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} className="outline-none" />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--popover))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 12,
                  fontSize: 12,
                  color: "hsl(var(--popover-foreground))",
                  boxShadow: "var(--shadow-md)"
                }}
                formatter={(v: number) => formatCurrency(v)}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <p className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground/60">Total Debt</p>
            <p className="font-display text-2xl font-bold text-foreground nums tracking-tighter">{formatCurrency(total)}</p>
          </div>
        </div>
        <ul className="w-full space-y-3 pt-2 border-t border-border/50" aria-label={title}>
          {data.map((d, i) => {
            const pct = total > 0 ? ((d.value / total) * 100).toFixed(0) : "0";
            return (
              <li key={d.name} className="flex items-center justify-between gap-3 p-1.5 rounded-lg hover:bg-muted/30 transition-colors">
                <span className="flex items-center gap-2.5 text-foreground font-medium text-sm">
                  <div
                    className="h-2.5 w-2.5 rounded-sm shadow-sm shrink-0"
                    style={{ background: COLORS[i % COLORS.length] }}
                    aria-hidden="true"
                  />
                  <span className="truncate max-w-[140px]">{d.name}</span>
                </span>
                <span className="text-muted-foreground font-bold text-sm nums whitespace-nowrap">
                  {formatCurrency(d.value)} 
                  <span className="ml-2 text-[10px] font-bold opacity-80 bg-muted px-1.5 py-0.5 rounded uppercase tracking-tighter inline-block align-middle">
                    {pct}%
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </article>
  );
}

export function buildCreditorData(list: Creditor[]) {
  return list
    .map((c) => ({ name: c.name, value: c.balance }))
    .sort((a, b) => b.value - a.value);
}

export function buildTypeData(list: Creditor[]) {
  const map = new Map<string, number>();
  list.forEach((c) => map.set(c.type, (map.get(c.type) || 0) + c.balance));
  return Array.from(map.entries())
    .map(([name, value]) => ({
      name: name
        .split("_")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" "),
      value,
    }))
    .sort((a, b) => b.value - a.value);
}
