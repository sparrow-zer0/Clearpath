import { useMemo, useState, useEffect } from "react";
import { CalendarClock, Coins, Flame, PiggyBank, Wallet } from "lucide-react";
import { useAuth } from "./AuthContext";
import { useDebt } from "./DebtContext";
import { ThemeToggle } from "./ThemeToggle";
import { MethodToggle } from "./MethodToggle";
import { HeroTargetCard } from "./dashboard/HeroTargetCard";
import { KpiCard } from "./dashboard/KpiCard";
import { PayoffTimelineChart } from "./dashboard/PayoffTimelineChart";
import { BreakdownDonut, buildCreditorData, buildTypeData } from "./dashboard/BreakdownDonut";
import { BudgetRing } from "./dashboard/BudgetRing";
import { calculatePayoff, formatCurrency, Method } from "../lib/debt";
import { Debt } from "../types";

export default function Dashboard({ onOpenMenu, onEditDebt }: { onOpenMenu: () => void, onEditDebt: (debt: any) => void }) {
  const { user } = useAuth();
  const { debts, stats } = useDebt();
  const [method, setMethod] = useState<Method>((user?.settings.payoffMethod as Method) || "snowball");

  useEffect(() => {
    if (user?.settings.payoffMethod) {
      setMethod(user.settings.payoffMethod as Method);
    }
  }, [user?.settings.payoffMethod]);

  const result = useMemo(
    () => calculatePayoff(debts, user?.settings.extraPayment || 0, method),
    [debts, user?.settings.extraPayment, method]
  );

  const totalDebt = debts.reduce((s, c) => s + c.currentBalance, 0);
  const totalMin = debts.reduce((s, c) => s + c.minimumPayment, 0);
  const target = debts.find((c) => c.id === result.targetId);
  const yearsLeft = (result.months / 12).toFixed(1);

  // Convert debts to Creditor format for sub-components if needed
  // hero card expects Creditor: { id, name, balance, apr, minPayment, type }
  const targetCreditor = target ? {
    id: target.id,
    name: target.creditorName,
    balance: target.currentBalance,
    apr: target.apr / 100, // HeroTargetCard might expect 0.22 for 22%
    minPayment: target.minimumPayment,
    type: target.category || 'other'
  } : null;

  const allCreditors = debts.map(d => ({
    id: d.id,
    name: d.creditorName,
    balance: d.currentBalance,
    apr: d.apr / 100,
    minPayment: d.minimumPayment,
    type: d.category || 'other'
  }));

  // Budget data from user if available
  const income = user?.budget?.monthlyIncome || 5000;
  const needs = (user?.budget?.housing || 0) + (user?.budget?.utilities || 0) + (user?.budget?.insurance || 0) + (user?.budget?.transportation || 0) + (user?.budget?.food || 0);
  const wants = (user?.budget?.fun || 0) + (user?.budget?.subscriptions || 0);
  const savingsAndDebt = (user?.budget?.emergencyFund || 0) + (user?.budget?.minimums || 0);
  const extraToDebt = user?.settings.extraPayment || 0;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/60">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 py-5 px-4 md:px-8">
          <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => window.location.reload()}>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Flame className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="font-display text-xl text-foreground">Clearpath</span>
          </div>
          <nav aria-label="Primary" className="hidden gap-1 md:flex">
            {["Dashboard", "Debts", "Budget", "Plan"].map((label, i) => (
              <button
                key={label}
                onClick={label === "Dashboard" ? undefined : onOpenMenu}
                className={`rounded-full px-4 py-1.5 text-sm transition-colors ${
                  i === 0
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
          <ThemeToggle />
        </div>
      </header>

      <main id="main" className="max-w-7xl mx-auto space-y-12 py-10 px-4 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground font-medium">Welcome back{user?.displayName ? `, ${user.displayName.split(' ')[0]}` : ''}</p>
            <h1 className="mt-1 font-display text-4xl text-foreground md:text-5xl text-balance tracking-tight">
              Your path to debt-free.
            </h1>
          </div>
          <MethodToggle value={method} onChange={setMethod} />
        </div>

        {targetCreditor ? (
          <HeroTargetCard target={targetCreditor} method={method} monthsLeft={result.months} />
        ) : debts.length > 0 && totalDebt === 0 ? (
          <div className="p-16 text-center border border-primary/20 bg-primary/5 rounded-3xl animate-fade-in">
            <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary mb-6">
              <PiggyBank className="h-8 w-8" />
            </div>
            <h2 className="text-3xl font-display text-foreground tracking-tight">You've cleared your path!</h2>
            <p className="mt-2 text-muted-foreground max-w-sm mx-auto">
              All your tracked debts have been paid off. Great job on reaching this milestone.
            </p>
          </div>
        ) : (
          <div className="p-12 text-center border-2 border-dashed border-border rounded-2xl">
            <p className="text-muted-foreground">Add your debts to clear your path.</p>
            <button 
              onClick={onOpenMenu}
              className="mt-4 px-6 py-2 bg-primary text-primary-foreground rounded-full text-sm font-medium"
            >
              Get Started
            </button>
          </div>
        )}

        <section aria-label="Key figures" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard
            label="Total debt"
            value={formatCurrency(totalDebt)}
            hint={`${debts.length} accounts`}
            icon={<Wallet className="h-4 w-4" />}
            variant="warning"
          />
          <KpiCard
            label="Months left"
            value={String(result.months)}
            hint={`~${yearsLeft} years`}
            icon={<CalendarClock className="h-4 w-4" />}
            variant="info"
          />
          <KpiCard
            label="Monthly payment"
            value={formatCurrency(totalMin + extraToDebt)}
            hint={`${formatCurrency(totalMin)} min + ${formatCurrency(extraToDebt)} extra`}
            icon={<Coins className="h-4 w-4" />}
            variant="primary"
          />
          <KpiCard
            label="Total interest"
            value={formatCurrency(result.totalInterest)}
            hint={`Using ${method}`}
            icon={<PiggyBank className="h-4 w-4" />}
          />
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-1 gap-8">
          <PayoffTimelineChart data={result.schedule} />
        </div>

        <section aria-label="Breakdowns" className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <BreakdownDonut
            title="By creditor"
            subtitle="Who you owe"
            data={buildCreditorData(allCreditors)}
            total={totalDebt}
          />
          <BreakdownDonut
            title="By debt type"
            subtitle="Composition of debt"
            data={buildTypeData(allCreditors)}
            total={totalDebt}
          />
          <BudgetRing
            income={income}
            needs={needs}
            wants={wants}
            savingsAndDebt={savingsAndDebt}
            extraToDebt={extraToDebt}
          />
        </section>

        <footer className="pt-8 text-center text-xs text-muted-foreground">
          Calculations are estimates. Update your debts and budget anytime.
        </footer>
      </main>
    </div>
  );
}
