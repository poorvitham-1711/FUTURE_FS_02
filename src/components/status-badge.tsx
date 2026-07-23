import { Badge } from "@/components/ui/badge";
import type { LeadStatus } from "@/lib/leads.functions";
import { cn } from "@/lib/utils";

const styles: Record<LeadStatus, string> = {
  New: "bg-primary/10 text-primary border-primary/20",
  Contacted: "bg-secondary/15 text-secondary border-secondary/30",
  Qualified: "bg-accent/20 text-accent-foreground border-accent/40",
  "Proposal Sent": "bg-warning/15 text-warning-foreground border-warning/40",
  Converted: "bg-success/15 text-success border-success/40",
  Lost: "bg-destructive/10 text-destructive border-destructive/30",
};

export function StatusBadge({ status, className }: { status: LeadStatus; className?: string }) {
  return (
    <Badge variant="outline" className={cn("font-medium", styles[status], className)}>
      {status}
    </Badge>
  );
}
