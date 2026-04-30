import { Method } from "../lib/debt";
import { cn } from "../lib/utils";

interface Props {
  value: Method;
  onChange: (method: Method) => void;
}

export function MethodToggle({ value, onChange }: Props) {
  return (
    <div className="inline-flex rounded-full bg-muted p-1 border border-border">
      <button
        onClick={() => onChange("snowball")}
        className={cn(
          "rounded-full px-4 py-1 text-xs font-medium transition-all",
          value === "snowball"
            ? "bg-background text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        Snowball
      </button>
      <button
        onClick={() => onChange("avalanche")}
        className={cn(
          "rounded-full px-4 py-1 text-xs font-medium transition-all",
          value === "avalanche"
            ? "bg-background text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        Avalanche
      </button>
    </div>
  );
}
