import React from 'react';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import { useDebt } from './DebtContext';
import { useAuth } from './AuthContext';
import { formatCurrency } from '../lib/utils';

function DebtDistributionChart() {
  const { stats } = useDebt();
  const { user } = useAuth();

  if (stats.categoryDistribution.length === 0) return null;

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-xl shadow-xl space-y-1">
          <p className="text-xs font-mono text-gray-500 uppercase tracking-widest">{data.category}</p>
          <p className="text-sm font-medium text-black dark:text-white">
            {formatCurrency(data.value, user?.settings.currency, user?.settings.locale)}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full h-[450px] bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 space-y-6">
      <h3 className="text-sm font-mono text-gray-500 uppercase tracking-widest">Debt Distribution</h3>
      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
        <PieChart margin={{ bottom: 20 }}>
          <Pie
            data={stats.categoryDistribution}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={100}
            paddingAngle={5}
            dataKey="value"
            nameKey="category"
          >
            {stats.categoryDistribution.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend 
            verticalAlign="bottom" 
            align="center" 
            iconType="circle"
            wrapperStyle={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em', paddingTop: '20px' }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export default React.memo(DebtDistributionChart);
