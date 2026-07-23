import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getLead, updateLead } from "@/lib/leads.functions";
import { LeadForm } from "@/components/lead-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";

const leadQuery = (id: string) =>
  queryOptions({ queryKey: ["leads", id], queryFn: () => getLead({ data: { id } }) });

export const Route = createFileRoute("/_authenticated/leads/$id/edit")({
  head: () => ({
    meta: [
      { title: "Edit Lead — Mini CRM" },
      { name: "description", content: "Update lead information." },
    ],
  }),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(leadQuery(params.id)),
  component: EditLead,
});

function EditLead() {
  const { id } = Route.useParams();
  const { data: lead } = useSuspenseQuery(leadQuery(id));
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const updateFn = useServerFn(updateLead);
  const mut = useMutation({
    mutationFn: updateFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      queryClient.invalidateQueries({ queryKey: ["leads", id] });
      toast.success("Lead updated");
      navigate({ to: "/leads/$id", params: { id } });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Edit lead</h1>
        <p className="text-muted-foreground">Update <strong>{lead.name}</strong>'s details.</p>
      </div>
      <Card>
        <CardHeader><CardTitle>Lead details</CardTitle></CardHeader>
        <CardContent>
          <LeadForm
            initial={lead}
            submitting={mut.isPending}
            onSubmit={(values) => mut.mutate({ data: { id, ...values } })}
            onCancel={() => navigate({ to: "/leads/$id", params: { id } })}
          />
        </CardContent>
      </Card>
    </div>
  );
}
