// Simplified chart component to avoid complex recharts type issues
import * as React from "react"

export const ChartContainer = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={className}>{children}</div>
);

export const ChartTooltip = ({ content, ...props }: any) => (
  <div {...props}>{content}</div>
);

export const ChartTooltipContent = React.forwardRef<HTMLDivElement, any>(
  ({ active, payload, label, ...props }, ref) => {
    if (!active || !payload?.length) return null;
    
    return (
      <div ref={ref} className="bg-card border border-border rounded-lg p-3 shadow-lg" {...props}>
        {label && <p className="font-medium mb-1">{label}</p>}
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex items-center gap-2">
            <div 
              className="w-3 h-3 rounded-full" 
              style={{ backgroundColor: entry.color }}
            />
            <span className="text-sm">{entry.name}: {entry.value}</span>
          </div>
        ))}
      </div>
    );
  }
);

ChartTooltipContent.displayName = "ChartTooltipContent";

export const ChartLegend = ({ content }: any) => content;

export const ChartLegendContent = React.forwardRef<HTMLDivElement, any>(
  ({ payload, ...props }, ref) => {
    if (!payload?.length) return null;
    
    return (
      <div ref={ref} className="flex items-center justify-center gap-4 pt-3" {...props}>
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex items-center gap-2">
            <div 
              className="w-3 h-3 rounded-full" 
              style={{ backgroundColor: entry.color }}
            />
            <span className="text-sm">{entry.value}</span>
          </div>
        ))}
      </div>
    );
  }
);

ChartLegendContent.displayName = "ChartLegendContent";