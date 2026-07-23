import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getLead, deleteLead, updateLeadStatus, updateLeadNotes, LEAD_STATUSES, type LeadStatus } from "@/lib/leads.functions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/status-badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { format, formatDistanceToNow, isPast, isToday } from "date-fns";
import { toast } from "sonner";
import { ArrowLeft, Building2, Calendar, Mail, Pencil, Phone, Trash2, User, Clock, Tag } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const leadQuery = (id: string) =>
  queryOptions({ queryKey: ["leads", id], queryFn: () => getLead({ data: { id } }) });

export const Route = createFileRoute("/_authenticated/leads/$id/")({
  head: () => ({
    meta: [
      { title: "Lead — Mini CRM" },
      { name: "description", content: "Lead details, notes, and follow-up." },
    ],
  }),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(leadQuery(params.id)),
  component: LeadDetails,
});

function LeadDetails() {
  const { id } = Route.useParams();
  const { data: lead } = useSuspenseQuery(leadQuery(id));
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const deleteFn = useServerFn(deleteLead);
  const statusFn = useServerFn(updateLeadStatus);
  const notesFn = useServerFn(updateLeadNotes);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["leads"] });
    queryClient.invalidateQueries({ queryKey: ["leads", id] });
  };

  const delMut = useMutation({
    mutationFn: deleteFn,
    onSuccess: () => { toast.success("Lead deleted"); invalidate(); navigate({ to: "/leads" }); },
    onError: (e: Error) => toast.error(e.message),
  });
  const statusMut = useMutation({
    mutationFn: statusFn,
    onSuccess: () => { toast.success("Status updated"); invalidate(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const [notes, setNotes] = useState(lead.notes ?? "");
  const [followUp, setFollowUp] = useState(
    lead.follow_up_date ? format(new Date(lead.follow_up_date), "yyyy-MM-dd'T'HH:mm") : "",
  );
  const notesMut = useMutation({
    mutationFn: notesFn,
    onSuccess: () => { toast.success("Saved"); invalidate(); },
    onError: (e: Error) => toast.error(e.message),
  });

  function saveNotes() {
    notesMut.mutate({
      data: {
        id,
        notes: notes.trim() ? notes : null,
        follow_up_date: followUp ? new Date(followUp).toISOString() : null,
      },
    });
  }

  const fu = lead.follow_up_date ? new Date(lead.follow_up_date) : null;
  const overdue = fu && isPast(fu) && !isToday(fu) && lead.status !== "Converted" && lead.status !== "Lost";

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="icon"><Link to="/leads"><ArrowLeft className="size-4" /></Link></Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{lead.name}</h1>
            <p className="text-muted-foreground">Added {formatDistanceToNow(new Date(lead.created_at))} ago</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline"><Link to="/leads/$id/edit" params={{ id }}><Pencil className="size-4" /> Edit</Link></Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="text-destructive hover:text-destructive"><Trash2 className="size-4" /> Delete</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this lead?</AlertDialogTitle>
                <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={() => delMut.mutate({ data: { id } })}
                >Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Contact info</CardTitle>
                <CardDescription>How to reach {lead.name}</CardDescription>
              </div>
              <StatusBadge status={lead.status} />
            </div>
          </CardHeader>
          <CardContent className="grid sm:grid-cols-2 gap-4">
            <InfoRow icon={<Mail className="size-4" />} label="Email">
              <a href={`mailto:${lead.email}`} className="text-primary hover:underline">{lead.email}</a>
            </InfoRow>
            <InfoRow icon={<Phone className="size-4" />} label="Phone">
              <a href={`tel:${lead.phone}`} className="text-primary hover:underline">{lead.phone}</a>
            </InfoRow>
            <InfoRow icon={<Building2 className="size-4" />} label="Company">{lead.company || "—"}</InfoRow>
            <InfoRow icon={<Tag className="size-4" />} label="Source">{lead.source || "—"}</InfoRow>
            <InfoRow icon={<Calendar className="size-4" />} label="Follow-up">
              <span className={cn(overdue && "text-destructive font-medium")}>
                {fu ? format(fu, "PPp") : "—"}
                {overdue && " · overdue"}
              </span>
            </InfoRow>
            <InfoRow icon={<Clock className="size-4" />} label="Last update">
              {formatDistanceToNow(new Date(lead.updated_at))} ago
            </InfoRow>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Update status</CardTitle></CardHeader>
          <CardContent>
            <Select value={lead.status} onValueChange={(v) => statusMut.mutate({ data: { id, status: v as LeadStatus } })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {LEAD_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Notes & follow-up</CardTitle>
          <CardDescription>Keep context so the next conversation feels effortless.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" rows={6} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add notes, past conversations, next steps..." />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="fu">Follow-up date</Label>
              <Input id="fu" type="datetime-local" value={followUp} onChange={(e) => setFollowUp(e.target.value)} />
            </div>
            <div className="flex items-end">
              <Button onClick={saveNotes} disabled={notesMut.isPending} className="w-full">
                {notesMut.isPending ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Timeline</CardTitle>
          <CardDescription>Key events for this lead</CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="relative border-l pl-6 space-y-6">
            <TimelineItem title="Lead created" description={format(new Date(lead.created_at), "PPp")} />
            {lead.updated_at !== lead.created_at && (
              <TimelineItem title="Last updated" description={format(new Date(lead.updated_at), "PPp")} />
            )}
            {fu && (
              <TimelineItem
                title="Follow-up scheduled"
                description={format(fu, "PPp") + (overdue ? " · overdue" : "")}
                tone={overdue ? "destructive" : "default"}
              />
            )}
            <TimelineItem
              title={`Status: ${lead.status}`}
              description="Current stage in your pipeline"
              tone="primary"
            />
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}

function InfoRow({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <div className="size-8 rounded-md bg-muted flex items-center justify-center text-muted-foreground shrink-0">{icon}</div>
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="font-medium break-words">{children}</p>
      </div>
    </div>
  );
}

function TimelineItem({ title, description, tone = "default" }: { title: string; description: string; tone?: "default" | "primary" | "destructive" }) {
  const dot = {
    default: "bg-muted-foreground",
    primary: "bg-primary",
    destructive: "bg-destructive",
  }[tone];
  return (
    <li className="relative">
      <span className={cn("absolute -left-[29px] top-1.5 size-3 rounded-full ring-4 ring-background", dot)} />
      <p className="font-medium">{title}</p>
      <p className="text-sm text-muted-foreground">{description}</p>
    </li>
  );
}
