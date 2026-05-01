import { useState } from "react";
import { ArrowRight, Target, Check, X, Loader2, DollarSign } from "lucide-react";
import { Creditor, Method, formatCurrencyDetailed } from "../../lib/debt";
import { Button } from "../ui/button";
import { useDebt } from "../DebtContext";
import { useAuth } from "../AuthContext";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "../../lib/utils";

interface Props {
  target: Creditor;
  method: Method;
  monthsLeft: number;
}

export function HeroTargetCard({ target, method, monthsLeft }: Props) {
  const { logPayment } = useDebt();
  const { user } = useAuth();
  const [isLogging, setIsLogging] = useState(false);
  const [amount, setAmount] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const reason =
    method === "snowball"
      ? "Smallest balance — knock it out for momentum."
      : "Highest APR — saves you the most interest.";

  // Suggested payment = minPayment + extra
  const suggestedAmount = target.minPayment + (user?.settings.extraPayment || 0);

  const handleLog = async () => {
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) return;

    setIsSubmitting(true);
    try {
      await logPayment(target.id, numAmount);
      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        setIsLogging(false);
        setAmount("");
      }, 2000);
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openLogging = () => {
    setAmount(suggestedAmount.toFixed(2));
    setIsLogging(true);
  };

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
      
      <AnimatePresence mode="wait">
        {!isLogging ? (
          <motion.div 
            key="display"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="relative flex flex-col gap-8 md:flex-row md:items-end md:justify-between"
          >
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
              <Button 
                onClick={openLogging}
                size="lg" 
                className="rounded-full px-8 py-6 h-auto text-base font-bold shadow-lg shadow-primary/20"
              >
                Update Progress
                <ArrowRight className="ml-2 h-5 w-5" aria-hidden="true" />
              </Button>
            </div>
          </motion.div>
        ) : (
          <motion.div 
            key="logging"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="relative flex flex-col items-center justify-center py-10 text-center"
          >
            {showSuccess ? (
              <motion.div 
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="flex flex-col items-center gap-4"
              >
                <div className="h-20 w-20 rounded-full bg-success/20 text-success flex items-center justify-center">
                  <Check className="h-10 w-10" />
                </div>
                <h3 className="text-3xl font-display font-bold tracking-tight">Payment Logged!</h3>
                <p className="text-muted-foreground">Updating your progress...</p>
              </motion.div>
            ) : (
              <div className="w-full max-w-sm space-y-8">
                <div>
                  <h3 className="text-3xl font-display font-bold tracking-tight">Log Payment</h3>
                  <p className="text-muted-foreground mt-2">How much did you pay {target.name}?</p>
                </div>

                <div className="relative">
                  <span className="absolute left-6 top-1/2 -translate-y-1/2 text-2xl font-bold text-muted-foreground/50">
                    <DollarSign className="h-8 w-8" />
                  </span>
                  <input
                    autoFocus
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full bg-secondary/50 border-2 border-primary/20 rounded-3xl py-8 pl-16 pr-8 text-5xl font-display font-bold text-foreground focus:border-primary focus:outline-none transition-all placeholder:text-muted-foreground/20"
                    placeholder="0.00"
                  />
                </div>

                <div className="flex gap-4">
                  <Button 
                    variant="secondary"
                    className="flex-1 rounded-full py-6 h-auto font-bold"
                    onClick={() => setIsLogging(false)}
                    disabled={isSubmitting}
                  >
                    <X className="mr-2 h-5 w-5" />
                    Cancel
                  </Button>
                  <Button 
                    className="flex-1 rounded-full py-6 h-auto font-bold"
                    onClick={handleLog}
                    disabled={isSubmitting || !amount || parseFloat(amount) <= 0}
                  >
                    {isSubmitting ? (
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    ) : (
                      <Check className="mr-2 h-5 w-5" />
                    )}
                    Confirm
                  </Button>
                </div>

                <div className="pt-4">
                  <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold">Recommended</p>
                  <button 
                    onClick={() => setAmount(suggestedAmount.toFixed(2))}
                    className="mt-2 text-sm font-medium text-primary hover:underline"
                  >
                    Set to {formatCurrencyDetailed(suggestedAmount)} (min + extra)
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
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
