import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LeadForm } from "@/components/lead-form";
import { createLead } from "@/lib/leads.functions";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export const Route = createFileRoute("/_authenticated/leads/new")({
  head: () => ({
    meta: [
      { title: "Add Lead — Mini CRM" },
      { name: "description", content: "Add a new client lead to your CRM." },
      { property: "og:title", content: "Add Lead — Mini CRM" },
      { property: "og:description", content: "Capture a new lead in seconds." },
    ],
  }),
  component: NewLead,
});

function NewLead() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const createFn = useServerFn(createLead);
  const mut = useMutation({
    mutationFn: createFn,
    onSuccess: (lead) => {
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      toast.success("Lead created");
      navigate({ to: "/leads/$id", params: { id: lead.id } });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Add lead</h1>
        <p className="text-muted-foreground">Capture the essentials — you can refine later.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Lead details</CardTitle>
          <CardDescription>All fields with * are required.</CardDescription>
        </CardHeader>
        <CardContent>
          <LeadForm
            submitting={mut.isPending}
            onSubmit={(values) => mut.mutate({ data: values })}
            onCancel={() => navigate({ to: "/leads" })}
          />
        </CardContent>
      </Card>
    </div>
  );
}
