import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { listLeads, type Lead } from "@/lib/leads.functions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  Users,
  UserPlus,
  Phone,
  Trophy,
  TrendingDown,
  TrendingUp,
  Calendar,
  ArrowUpRight,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { format, isPast, isToday } from "date-fns";
import { cn } from "@/lib/utils";

const leadsQuery = queryOptions({
  queryKey: ["leads"],
  queryFn: () => listLeads(),
});

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Mini CRM" },
      { name: "description", content: "Overview of your leads, conversions, and follow-ups." },
      { property: "og:title", content: "Dashboard — Mini CRM" },
      { property: "og:description", content: "Your lead pipeline at a glance." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(leadsQuery),
  component: Dashboard,
});

function Dashboard() {
  const { data: leads } = useSuspenseQuery(leadsQuery);

  const total = leads.length;
  const byStatus = (s: string) => leads.filter((l) => l.status === s).length;
  const newCount = byStatus("New");
  const contacted = byStatus("Contacted");
  const converted = byStatus("Converted");
  const lost = byStatus("Lost");
  const conversionRate = total > 0 ? Math.round((converted / total) * 100) : 0;

  const recent = leads.slice(0, 5);
  const followUps = leads
    .filter((l) => l.follow_up_date && l.status !== "Converted" && l.status !== "Lost")
    .sort((a, b) => new Date(a.follow_up_date!).getTime() - new Date(b.follow_up_date!).getTime())
    .slice(0, 6);

  // Monthly chart data (last 6 months)
  const monthly: { month: string; leads: number; converted: number }[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const label = format(d, "MMM");
    const inMonth = leads.filter((l) => {
      const c = new Date(l.created_at);
      return c.getMonth() === d.getMonth() && c.getFullYear() === d.getFullYear();
    });
    monthly.push({
      month: label,
      leads: inMonth.length,
      converted: inMonth.filter((l) => l.status === "Converted").length,
    });
  }

  const statusPie = [
    { name: "New", value: newCount, color: "var(--chart-1)" },
    { name: "Contacted", value: contacted, color: "var(--chart-2)" },
    { name: "Qualified", value: byStatus("Qualified"), color: "var(--chart-3)" },
    { name: "Proposal Sent", value: byStatus("Proposal Sent"), color: "var(--chart-4)" },
    { name: "Converted", value: converted, color: "var(--chart-5)" },
    { name: "Lost", value: lost, color: "oklch(0.6 0.24 27)" },
  ].filter((s) => s.value > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back — here's your pipeline snapshot.</p>
        </div>
        <Button asChild>
          <Link to="/leads/new">
            <UserPlus className="size-4" /> Add Lead
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
        <StatCard icon={<Users className="size-4" />} label="Total Leads" value={total} tone="primary" />
        <StatCard icon={<UserPlus className="size-4" />} label="New" value={newCount} tone="primary" />
        <StatCard icon={<Phone className="size-4" />} label="Contacted" value={contacted} tone="secondary" />
        <StatCard icon={<Trophy className="size-4" />} label="Converted" value={converted} tone="success" />
        <StatCard icon={<TrendingDown className="size-4" />} label="Lost" value={lost} tone="destructive" />
        <StatCard icon={<TrendingUp className="size-4" />} label="Conv. Rate" value={`${conversionRate}%`} tone="accent" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Leads over time</CardTitle>
            <CardDescription>Last 6 months</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} allowDecimals={false} />
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} />
                <Bar dataKey="leads" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="converted" fill="var(--chart-5)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Status distribution</CardTitle>
            <CardDescription>Current pipeline mix</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {statusPie.length === 0 ? (
              <EmptyState>No leads yet</EmptyState>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusPie} innerRadius={45} outerRadius={80} dataKey="value" paddingAngle={2}>
                    {statusPie.map((s, i) => (
                      <Cell key={i} fill={s.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Recent leads</CardTitle>
              <CardDescription>The last 5 leads you added</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/leads">View all <ArrowUpRight className="size-3" /></Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <EmptyState>
                No leads yet.{" "}
                <Link to="/leads/new" className="text-primary underline">
                  Add your first lead
                </Link>
              </EmptyState>
            ) : (
              <ul className="divide-y">
                {recent.map((l) => (
                  <li key={l.id} className="py-3 flex items-center justify-between gap-3">
                    <Link to="/leads/$id" params={{ id: l.id }} className="flex items-center gap-3 flex-1 min-w-0 hover:opacity-80">
                      <div className="size-9 rounded-full gradient-primary text-primary-foreground flex items-center justify-center font-semibold text-sm shrink-0">
                        {l.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium truncate">{l.name}</p>
                        <p className="text-xs text-muted-foreground truncate">{l.company || l.email}</p>
                      </div>
                    </Link>
                    <StatusBadge status={l.status} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upcoming follow-ups</CardTitle>
            <CardDescription>Don't lose momentum</CardDescription>
          </CardHeader>
          <CardContent>
            {followUps.length === 0 ? (
              <EmptyState>No scheduled follow-ups</EmptyState>
            ) : (
              <ul className="space-y-3">
                {followUps.map((l) => {
                  const d = new Date(l.follow_up_date!);
                  const overdue = isPast(d) && !isToday(d);
                  return (
                    <li key={l.id}>
                      <Link
                        to="/leads/$id"
                        params={{ id: l.id }}
                        className={cn(
                          "flex items-center gap-3 rounded-lg p-2 hover:bg-muted transition-colors",
                          overdue && "bg-destructive/5",
                        )}
                      >
                        <Calendar className={cn("size-4 shrink-0", overdue ? "text-destructive" : "text-muted-foreground")} />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{l.name}</p>
                          <p className={cn("text-xs", overdue ? "text-destructive" : "text-muted-foreground")}>
                            {format(d, "MMM d, yyyy")} {overdue && "· overdue"}
                          </p>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  tone: "primary" | "secondary" | "accent" | "success" | "destructive";
}) {
  const toneMap: Record<typeof tone, string> = {
    primary: "bg-primary/10 text-primary",
    secondary: "bg-secondary/15 text-secondary",
    accent: "bg-accent/20 text-accent-foreground",
    success: "bg-success/15 text-success",
    destructive: "bg-destructive/10 text-destructive",
  };
  return (
    <Card className="relative overflow-hidden">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</span>
          <div className={cn("size-8 rounded-lg flex items-center justify-center", toneMap[tone])}>{icon}</div>
        </div>
        <p className="text-3xl font-bold mt-2">{value}</p>
      </CardContent>
    </Card>
  );
}

function EmptyState({ children }: { children: React.ReactNode }) {
  return <div className="flex items-center justify-center h-full min-h-32 text-sm text-muted-foreground">{children}</div>;
}

// silence unused import when tree-shaken
export type _L = Lead;
