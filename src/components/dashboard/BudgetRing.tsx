import { formatCurrency } from "../../lib/debt";

interface Props {
  income: number;
  needs: number;
  wants: number;
  savingsAndDebt: number;
  extraToDebt: number;
}

export function BudgetRing({ income, needs, wants, savingsAndDebt, extraToDebt }: Props) {
  const segments = [
    { label: "Needs (50%)",   value: needs,           color: "hsl(var(--chart-2))", target: 0.5 },
    { label: "Wants (30%)",   value: wants,           color: "hsl(var(--chart-3))", target: 0.3 },
    { label: "Save + debt (20%)", value: savingsAndDebt, color: "hsl(var(--chart-1))", target: 0.2 },
  ];

  // SVG ring math
  const r = 70;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <article
      aria-labelledby="budget-heading"
      className="rounded-2xl border border-border bg-card p-6 shadow-soft hover:shadow-card transition-shadow"
    >
      <header className="mb-6">
        <h3 id="budget-heading" className="text-base font-semibold text-foreground tracking-tight">
          Budget Allocation
        </h3>
        <p className="text-sm text-muted-foreground">Monthly breakdown (50/30/20 rule)</p>
      </header>

      <div className="flex flex-col items-center gap-8">
        <div className="relative h-56 w-56 shrink-0 lg:h-64 lg:w-64">
          <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90">
            <circle cx="90" cy="90" r={r} fill="none" stroke="hsl(var(--muted)/0.5)" strokeWidth="18" />
            {segments.map((s, i) => {
              const len = (s.value / income) * c;
              const dash = `${len} ${c - len}`;
              const dashoffset = -offset;
              offset += len;
              return (
                <circle
                  key={i}
                  cx="90"
                  cy="90"
                  r={r}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="18"
                  strokeLinecap="round"
                  strokeDasharray={dash}
                  strokeDashoffset={dashoffset}
                  className="transition-all duration-1000 ease-out"
                />
              );
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <p className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground/60">Total Budget</p>
            <p className="font-display text-2xl font-bold text-foreground nums tracking-tighter">{formatCurrency(income)}</p>
          </div>
        </div>

        <ul className="w-full space-y-4 pt-2 border-t border-border/50">
          {segments.map((s) => {
            const actualPct = (s.value / income) * 100;
            return (
              <li key={s.label} className="group">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="flex items-center gap-2.5 font-medium text-foreground text-sm">
                    <div className="h-3 w-3 rounded-sm shadow-sm shrink-0" style={{ background: s.color }} aria-hidden="true" />
                    {s.label}
                  </span>
                  <span className="font-bold text-muted-foreground text-sm nums whitespace-nowrap">
                    {formatCurrency(s.value)}
                    <span className="ml-2 text-[10px] font-bold opacity-80 bg-muted px-1.5 py-0.5 rounded uppercase tracking-tighter inline-block align-middle">
                      {actualPct.toFixed(0)}%
                    </span>
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted/50 border border-border/5" role="presentation">
                  <div 
                    className="h-full rounded-full transition-all duration-1000 ease-out opacity-80 group-hover:opacity-100" 
                    style={{ width: `${actualPct}%`, background: s.color }} 
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mt-8 rounded-xl border border-primary/10 bg-primary/5 p-4 flex items-center justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-primary font-bold">Extra Debt Buffer</p>
          <p className="mt-1 font-display text-2xl text-primary font-bold nums">{formatCurrency(extraToDebt)}</p>
        </div>
        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
          <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
        </div>
      </div>
    </article>
  );
}
