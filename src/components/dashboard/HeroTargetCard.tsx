import { ArrowRight, Target } from "lucide-react";
import { Creditor, Method, formatCurrencyDetailed } from "../../lib/debt";
import { Button } from "../ui/button";

interface Props {
  target: Creditor;
  method: Method;
  monthsLeft: number;
}

export function HeroTargetCard({ target, method, monthsLeft }: Props) {
  const reason =
    method === "snowball"
      ? "Smallest balance — knock it out for momentum."
      : "Highest APR — saves you the most interest.";

  return (
    <section
      aria-labelledby="target-heading"
      className="relative overflow-hidden rounded-3xl border border-primary/20 bg-card p-8 shadow-card animate-fade-in md:p-10"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-primary/20 opacity-40 blur-[100px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -bottom-24 h-64 w-64 rounded-full bg-chart-2/20 opacity-30 blur-[80px]"
      />
      <div className="relative flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-semibold uppercase tracking-widest text-primary">
            <Target className="h-3.5 w-3.5" aria-hidden="true" />
            Active Target · {method}
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground/80 uppercase tracking-wider">Current priority</p>
            <h2 id="target-heading" className="mt-2 font-display text-5xl text-foreground md:text-6xl tracking-tight">
              {target.name}
            </h2>
            <p className="mt-4 max-w-lg text-lg text-muted-foreground/90 text-pretty leading-relaxed font-medium">
              {reason}
            </p>
          </div>

          <div className="flex flex-wrap gap-x-12 gap-y-4 pt-4">
            <Stat label="Current Balance" value={formatCurrencyDetailed(target.balance)} color="text-foreground" />
            <Stat label="Interest Rate" value={`${(target.apr * 100).toFixed(2)}%`} color="text-chart-5" />
            <Stat label="Min Payment" value={formatCurrencyDetailed(target.minPayment)} color="text-foreground" />
          </div>
        </div>

        <div className="flex flex-col items-start gap-4 md:items-end shrink-0">
          <div className="md:text-right bg-background/40 backdrop-blur-sm p-4 rounded-2xl border border-border/50">
            <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold">Clear in</p>
            <div className="flex items-baseline gap-1 md:justify-end">
              <p className="font-display text-6xl text-primary nums tracking-tighter">{monthsLeft}</p>
              <p className="text-sm font-bold text-primary/70 uppercase">mo</p>
            </div>
            <p className="text-[10px] text-muted-foreground/60 uppercase font-bold tracking-tighter">Est. Completion</p>
          </div>
          <Button size="lg" className="rounded-full px-8 py-6 h-auto text-base font-bold shadow-lg shadow-primary/20">
            Update Progress
            <ArrowRight className="ml-2 h-5 w-5" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </section>
  );
}

function Stat({ label, value, color = "text-foreground" }: { label: string; value: string; color?: string }) {
  return (
    <div className="space-y-1">
      <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">{label}</p>
      <p className={`text-xl font-bold nums ${color}`}>{value}</p>
    </div>
  );
}
