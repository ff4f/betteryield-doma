import { AreaChart, Area, ResponsiveContainer } from 'recharts';
import { usePortfolioSlice } from '@/store/usePortfolioSlice';

export const PnLSparkline = () => {
  const { snapshots } = usePortfolioSlice();

  if (!snapshots || snapshots.length === 0) {
    return (
      <div className="h-12 w-full bg-muted/20 rounded animate-pulse" />
    );
  }

  const isPositive = snapshots[snapshots.length - 1]?.value > snapshots[0]?.value;

  return (
    <div className="h-12 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={snapshots}>
          <defs>
            <linearGradient id="sparklineGradient" x1="0" y1="0" x2="0" y2="1">
              <stop 
                offset="5%" 
                stopColor={isPositive ? "hsl(142, 76%, 56%)" : "hsl(0, 84%, 60%)"} 
                stopOpacity={0.3}
              />
              <stop 
                offset="95%" 
                stopColor={isPositive ? "hsl(142, 76%, 56%)" : "hsl(0, 84%, 60%)"} 
                stopOpacity={0}
              />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="value"
            stroke={isPositive ? "hsl(142, 76%, 56%)" : "hsl(0, 84%, 60%)"}
            strokeWidth={2}
            fill="url(#sparklineGradient)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};