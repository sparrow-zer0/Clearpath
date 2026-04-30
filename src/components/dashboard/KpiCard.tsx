import { ReactNode } from "react";

interface Props {
  label: string;
  value: string;
  hint?: string;
  icon?: ReactNode;
  variant?: "default" | "primary" | "warning" | "info";
}

export function KpiCard({ label, value, hint, icon, variant = "default" }: Props) {
  const colorMap = {
    default: "text-foreground",
    primary: "text-primary",
    warning: "text-warning",
    info: "text-info",
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-soft transition-all hover:shadow-card hover:-translate-y-0.5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
        {icon && <span className="text-muted-foreground/60" aria-hidden="true">{icon}</span>}
      </div>
      <p className={`mt-3 font-display text-3xl nums ${colorMap[variant]}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground/80">{hint}</p>}
    </div>
  );
}
