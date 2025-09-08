import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { usePortfolioSlice } from '@/store/usePortfolioSlice';

const COLORS = {
  'com': 'hsl(217, 91%, 60%)',
  'ai': 'hsl(263, 85%, 70%)',
  'io': 'hsl(142, 76%, 56%)',
  'xyz': 'hsl(38, 92%, 60%)',
  'org': 'hsl(0, 84%, 60%)',
  'default': 'hsl(240, 5%, 65%)'
};

export const AllocationChart = () => {
  const { allocationByTld } = usePortfolioSlice();

  const data = Object.entries(allocationByTld).map(([tld, count]) => ({
    name: `.${tld}`,
    value: count,
    percentage: ((count / Object.values(allocationByTld).reduce((a, b) => a + b, 0)) * 100).toFixed(1)
  }));

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
          <p className="font-medium">{data.name}</p>
          <p className="text-sm text-muted-foreground">
            {data.value} domains ({data.percentage}%)
          </p>
        </div>
      );
    }
    return null;
  };

  if (data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-muted-foreground">
        No holdings to display
      </div>
    );
  }

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={100}
            paddingAngle={2}
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell 
                key={`cell-${index}`} 
                fill={COLORS[entry.name.slice(1) as keyof typeof COLORS] || COLORS.default}
              />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend 
            verticalAlign="bottom" 
            height={36}
            formatter={(value, entry: any) => (
              <span style={{ color: entry.color }}>
                {value} ({entry.payload?.percentage}%)
              </span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};