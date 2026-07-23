import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LEAD_STATUSES, LEAD_SOURCES, type Lead } from "@/lib/leads.functions";
import { format } from "date-fns";

const schema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  email: z.string().trim().email("Invalid email").max(200),
  phone: z.string().trim().min(5, "Phone is required").max(40),
  company: z.string().trim().max(120).optional(),
  source: z.string().trim().max(60).optional(),
  status: z.enum(LEAD_STATUSES),
  notes: z.string().trim().max(4000).optional(),
  follow_up_date: z.string().optional(),
});

export type LeadFormValues = z.infer<typeof schema>;

export function LeadForm({
  initial,
  submitting,
  onSubmit,
  onCancel,
}: {
  initial?: Lead;
  submitting?: boolean;
  onSubmit: (values: {
    name: string;
    email: string;
    phone: string;
    company: string | null;
    source: string | null;
    status: (typeof LEAD_STATUSES)[number];
    notes: string | null;
    follow_up_date: string | null;
  }) => void;
  onCancel?: () => void;
}) {
  const form = useForm<LeadFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: initial?.name ?? "",
      email: initial?.email ?? "",
      phone: initial?.phone ?? "",
      company: initial?.company ?? "",
      source: initial?.source ?? "",
      status: initial?.status ?? "New",
      notes: initial?.notes ?? "",
      follow_up_date: initial?.follow_up_date
        ? format(new Date(initial.follow_up_date), "yyyy-MM-dd'T'HH:mm")
        : "",
    },
  });

  const { register, handleSubmit, formState: { errors }, watch, setValue } = form;

  const status = watch("status");
  const source = watch("source");

  const submit = handleSubmit((v) => {
    onSubmit({
      name: v.name,
      email: v.email,
      phone: v.phone,
      company: v.company?.trim() || null,
      source: v.source?.trim() || null,
      status: v.status,
      notes: v.notes?.trim() || null,
      follow_up_date: v.follow_up_date ? new Date(v.follow_up_date).toISOString() : null,
    });
  });

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Name *" error={errors.name?.message}>
          <Input {...register("name")} placeholder="Jane Doe" />
        </Field>
        <Field label="Email *" error={errors.email?.message}>
          <Input type="email" {...register("email")} placeholder="jane@company.com" />
        </Field>
        <Field label="Phone *" error={errors.phone?.message}>
          <Input {...register("phone")} placeholder="+1 555 123 4567" />
        </Field>
        <Field label="Company" error={errors.company?.message}>
          <Input {...register("company")} placeholder="Acme Inc." />
        </Field>
        <Field label="Source" error={errors.source?.message}>
          <Select value={source || ""} onValueChange={(v) => setValue("source", v)}>
            <SelectTrigger><SelectValue placeholder="Select a source" /></SelectTrigger>
            <SelectContent>
              {LEAD_SOURCES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Status" error={errors.status?.message}>
          <Select value={status} onValueChange={(v) => setValue("status", v as any)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {LEAD_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Follow-up date" error={errors.follow_up_date?.message}>
          <Input type="datetime-local" {...register("follow_up_date")} />
        </Field>
      </div>
      <Field label="Notes" error={errors.notes?.message}>
        <Textarea rows={4} {...register("notes")} placeholder="Anything worth remembering..." />
      </Field>
      <div className="flex justify-end gap-2 pt-2">
        {onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" disabled={submitting}>
          {submitting ? "Saving..." : initial ? "Save changes" : "Create lead"}
        </Button>
      </div>
    </form>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
