import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface InsightBadgeProps {
  tag: string | null | undefined;
  className?: string;
}

export function InsightBadge({ tag, className }: InsightBadgeProps) {
  if (!tag) return null;

  const normalizedTag = tag.toLowerCase().replace(/_/g, " ");

  let colorClass = "bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-300";
  
  if (normalizedTag.includes("hidden strength")) {
    colorClass = "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800";
  } else if (normalizedTag.includes("blind spot")) {
    colorClass = "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800";
  } else if (normalizedTag.includes("aligned")) {
    colorClass = "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800";
  } else if (normalizedTag.includes("emerging")) {
    colorClass = "bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-300 dark:border-indigo-800";
  } else if (normalizedTag.includes("development risk") || normalizedTag.includes("risk")) {
    colorClass = "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800";
  }

  return (
    <Badge variant="outline" className={cn("font-medium whitespace-nowrap", colorClass, className)}>
      {tag}
    </Badge>
  );
}

interface ComparisonLabelProps {
  label: string | null | undefined;
  variance?: number | null;
  className?: string;
}

export function ComparisonLabel({ label, variance, className }: ComparisonLabelProps) {
  if (!label) return null;

  const isPositive = variance && variance > 0;
  const isNegative = variance && variance < 0;

  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <span className="text-xs text-muted-foreground">{label}</span>
      {variance !== null && variance !== undefined && (
        <span className={cn(
          "text-xs font-mono font-medium",
          isPositive ? "text-emerald-600 dark:text-emerald-400" : isNegative ? "text-red-600 dark:text-red-400" : "text-muted-foreground"
        )}>
          ({isPositive ? "+" : ""}{variance.toFixed(1)})
        </span>
      )}
    </div>
  );
}
