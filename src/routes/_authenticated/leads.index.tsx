import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { listLeads, deleteLead, updateLeadStatus, LEAD_STATUSES, LEAD_SOURCES, type Lead, type LeadStatus } from "@/lib/leads.functions";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  ArrowUpDown,
  Download,
  Eye,
  MoreHorizontal,
  Pencil,
  Search,
  Trash2,
  UserPlus,
  Upload,
} from "lucide-react";
import { format, isPast, isToday } from "date-fns";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const leadsQuery = queryOptions({ queryKey: ["leads"], queryFn: () => listLeads() });

export const Route = createFileRoute("/_authenticated/leads/")({
  head: () => ({
    meta: [
      { title: "Leads — Mini CRM" },
      { name: "description", content: "Manage every lead in one searchable, filterable table." },
      { property: "og:title", content: "Leads — Mini CRM" },
      { property: "og:description", content: "Search, filter, and manage your leads." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(leadsQuery),
  component: LeadsIndex,
});

type SortKey = "name" | "email" | "company" | "status" | "created_at" | "follow_up_date";

function LeadsIndex() {
  const { data: leads } = useSuspenseQuery(leadsQuery);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string>("all");
  const [source, setSource] = useState<string>("all");
  const [sortKey, setSortKey] = useState<SortKey>("created_at");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [pendingDelete, setPendingDelete] = useState<Lead | null>(null);

  const queryClient = useQueryClient();
  const deleteFn = useServerFn(deleteLead);
  const updateStatusFn = useServerFn(updateLeadStatus);

  const delMut = useMutation({
    mutationFn: deleteFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      toast.success("Lead deleted");
      setPendingDelete(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const statusMut = useMutation({
    mutationFn: updateStatusFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      toast.success("Status updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    let arr = leads.filter((l) => {
      if (status !== "all" && l.status !== status) return false;
      if (source !== "all" && (l.source ?? "") !== source) return false;
      if (query) {
        return (
          l.name.toLowerCase().includes(query) ||
          l.email.toLowerCase().includes(query) ||
          (l.company ?? "").toLowerCase().includes(query) ||
          l.phone.toLowerCase().includes(query)
        );
      }
      return true;
    });
    arr = [...arr].sort((a, b) => {
      const av = (a[sortKey] ?? "") as string;
      const bv = (b[sortKey] ?? "") as string;
      if (av === bv) return 0;
      const cmp = av > bv ? 1 : -1;
      return sortDir === "asc" ? cmp : -cmp;
    });
    return arr;
  }, [leads, q, status, source, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  function toggleSort(k: SortKey) {
    if (sortKey === k) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(k);
      setSortDir("asc");
    }
  }

  function exportCsv() {
    const headers = ["Name", "Email", "Phone", "Company", "Source", "Status", "Follow-up", "Created"];
    const rows = filtered.map((l) =>
      [l.name, l.email, l.phone, l.company ?? "", l.source ?? "", l.status, l.follow_up_date ?? "", l.created_at]
        .map((v) => `"${String(v).replaceAll('"', '""')}"`)
        .join(","),
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `leads-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Leads</h1>
          <p className="text-muted-foreground">{filtered.length} of {leads.length} leads</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={exportCsv}>
            <Download className="size-4" /> Export CSV
          </Button>
          <Button asChild variant="outline">
            <Link to="/settings"><Upload className="size-4" /> Import</Link>
          </Button>
          <Button asChild>
            <Link to="/leads/new"><UserPlus className="size-4" /> Add Lead</Link>
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-56">
              <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search name, email, company, phone..." className="pl-9" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
            </div>
            <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1); }}>
              <SelectTrigger className="w-44"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {LEAD_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={source} onValueChange={(v) => { setSource(v); setPage(1); }}>
              <SelectTrigger className="w-44"><SelectValue placeholder="Source" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All sources</SelectItem>
                {LEAD_SOURCES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <SortableHead onClick={() => toggleSort("name")}>Name</SortableHead>
                  <SortableHead onClick={() => toggleSort("email")}>Email</SortableHead>
                  <TableHead>Phone</TableHead>
                  <SortableHead onClick={() => toggleSort("company")}>Company</SortableHead>
                  <TableHead>Source</TableHead>
                  <SortableHead onClick={() => toggleSort("status")}>Status</SortableHead>
                  <SortableHead onClick={() => toggleSort("follow_up_date")}>Follow-up</SortableHead>
                  <SortableHead onClick={() => toggleSort("created_at")}>Created</SortableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paged.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
                      No leads match your filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  paged.map((l) => {
                    const fu = l.follow_up_date ? new Date(l.follow_up_date) : null;
                    const overdue = fu && isPast(fu) && !isToday(fu) && l.status !== "Converted" && l.status !== "Lost";
                    return (
                      <TableRow key={l.id} className="group">
                        <TableCell className="font-medium">
                          <Link to="/leads/$id" params={{ id: l.id }} className="hover:text-primary transition-colors">
                            {l.name}
                          </Link>
                        </TableCell>
                        <TableCell><a href={`mailto:${l.email}`} className="text-muted-foreground hover:text-primary">{l.email}</a></TableCell>
                        <TableCell><a href={`tel:${l.phone}`} className="text-muted-foreground hover:text-primary">{l.phone}</a></TableCell>
                        <TableCell>{l.company || <span className="text-muted-foreground">—</span>}</TableCell>
                        <TableCell>{l.source || <span className="text-muted-foreground">—</span>}</TableCell>
                        <TableCell>
                          <Select value={l.status} onValueChange={(v) => statusMut.mutate({ data: { id: l.id, status: v as LeadStatus } })}>
                            <SelectTrigger className="h-8 w-[140px] border-0 bg-transparent p-1 shadow-none">
                              <StatusBadge status={l.status} />
                            </SelectTrigger>
                            <SelectContent>
                              {LEAD_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell className={cn("text-sm", overdue && "text-destructive font-medium")}>
                          {fu ? format(fu, "MMM d, yyyy") : <span className="text-muted-foreground">—</span>}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">{format(new Date(l.created_at), "MMM d")}</TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="size-8"><MoreHorizontal className="size-4" /></Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuItem asChild><Link to="/leads/$id" params={{ id: l.id }}><Eye className="size-4" /> View</Link></DropdownMenuItem>
                              <DropdownMenuItem asChild><Link to="/leads/$id/edit" params={{ id: l.id }}><Pencil className="size-4" /> Edit</Link></DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setPendingDelete(l)}>
                                <Trash2 className="size-4" /> Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Page {currentPage} of {totalPages}</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous</Button>
                <Button variant="outline" size="sm" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}>Next</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={!!pendingDelete} onOpenChange={(o) => !o && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this lead?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove <strong>{pendingDelete?.name}</strong>. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => pendingDelete && delMut.mutate({ data: { id: pendingDelete.id } })}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function SortableHead({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <TableHead>
      <button onClick={onClick} className="flex items-center gap-1 hover:text-foreground transition-colors">
        {children} <ArrowUpDown className="size-3" />
      </button>
    </TableHead>
  );
}
