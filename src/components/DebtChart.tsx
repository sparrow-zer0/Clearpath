import React, { useMemo } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import { useDebt } from './DebtContext';
import { useAuth } from './AuthContext';
import { formatCurrency } from '../lib/utils';

function DebtChart() {
  const { stats } = useDebt();
  const { user } = useAuth();

  const data = useMemo(() => {
    if (!stats.projection || stats.projection.length === 0) return [];
    
    // Create formatter once
    const formatter = new Intl.DateTimeFormat(user?.settings.locale || 'en-US', {
      month: 'short',
      year: '2-digit'
    });

    return stats.projection.map(p => ({
      ...p,
      formattedDate: formatter.format(new Date(p.date))
    }));
  }, [stats.projection, user?.settings.locale]);

  if (data.length === 0) return null;

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-xl shadow-xl space-y-2">
          <p className="text-xs font-mono text-gray-500 uppercase tracking-widest">{label}</p>
          <div className="space-y-1">
            <p className="text-sm font-medium text-black dark:text-white">
              Debt: {formatCurrency(payload[0].value, user?.settings.currency, user?.settings.locale)}
            </p>
            <p className="text-sm font-medium text-purple-500">
              Interest: {formatCurrency(payload[1].value, user?.settings.currency, user?.settings.locale)}
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full h-[450px] bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 space-y-6">
      <h3 className="text-sm font-mono text-gray-500 uppercase tracking-widest">Payoff Projection</h3>
      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
        <AreaChart
          data={data}
          margin={{ top: 10, right: 10, left: 16, bottom: 20 }}
        >
          <defs>
            <linearGradient id="colorDebt" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#FF2E7E" stopOpacity={0.1} />
              <stop offset="95%" stopColor="#FF2E7E" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="colorInterest" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#A855F7" stopOpacity={0.1} />
              <stop offset="95%" stopColor="#A855F7" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f1f1" />
          <XAxis 
            dataKey="formattedDate" 
            axisLine={false} 
            tickLine={false} 
            tick={{ fontSize: 10, fill: '#9ca3af' }}
            minTickGap={30}
          />
          <YAxis 
            axisLine={false} 
            tickLine={false} 
            tick={{ fontSize: 10, fill: '#9ca3af' }}
            tickFormatter={(value) => `$${value >= 1000 ? (value / 1000).toFixed(0) + 'k' : value}`}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend 
            verticalAlign="top" 
            align="right" 
            iconType="circle"
            wrapperStyle={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em', paddingBottom: '20px' }}
          />
          <Area
            name="Remaining Debt"
            type="monotone"
            dataKey="remainingBalance"
            stroke="#FF2E7E"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#colorDebt)"
          />
          <Area
            name="Total Interest Paid"
            type="monotone"
            dataKey="totalInterestPaid"
            stroke="#A855F7"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#colorInterest)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export default React.memo(DebtChart);
