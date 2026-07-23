import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { bulkCreateLeads, LEAD_STATUSES } from "@/lib/leads.functions";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Upload } from "lucide-react";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Mini CRM" },
      { name: "description", content: "Manage your account and import leads." },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ""));
  }, []);

  const bulkFn = useServerFn(bulkCreateLeads);
  const bulkMut = useMutation({
    mutationFn: bulkFn,
    onSuccess: (res) => {
      toast.success(`Imported ${res.count} leads`);
      queryClient.invalidateQueries({ queryKey: ["leads"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const text = await file.text();
      const rows = parseCSV(text);
      if (rows.length === 0) throw new Error("CSV is empty");
      const [headerRow, ...body] = rows;
      const headers = headerRow.map((h) => h.toLowerCase().trim());
      const idx = (k: string) => headers.findIndex((h) => h === k || h.includes(k));
      const nameI = idx("name");
      const emailI = idx("email");
      const phoneI = idx("phone");
      const companyI = idx("company");
      const sourceI = idx("source");
      const statusI = idx("status");
      const notesI = idx("notes");
      if (nameI < 0 || emailI < 0 || phoneI < 0) {
        throw new Error("CSV must contain name, email, phone columns");
      }
      const leads = body
        .filter((r) => r.length && r[nameI])
        .map((r) => ({
          name: r[nameI]?.trim() ?? "",
          email: r[emailI]?.trim() ?? "",
          phone: r[phoneI]?.trim() ?? "",
          company: companyI >= 0 ? r[companyI]?.trim() || null : null,
          source: sourceI >= 0 ? r[sourceI]?.trim() || null : null,
          status: (statusI >= 0 && LEAD_STATUSES.includes(r[statusI]?.trim() as any)
            ? r[statusI].trim()
            : "New") as (typeof LEAD_STATUSES)[number],
          notes: notesI >= 0 ? r[notesI]?.trim() || null : null,
        }));
      if (leads.length === 0) throw new Error("No valid rows found");
      bulkMut.mutate({ data: { leads } });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Import failed");
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  }

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Account and workspace preferences.</p>
      </div>

      <Card>
        <CardHeader><CardTitle>Account</CardTitle><CardDescription>Your admin profile</CardDescription></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Email</Label>
            <Input value={email} disabled />
          </div>
          <Button variant="outline" onClick={signOut}>Sign out</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Import leads from CSV</CardTitle>
          <CardDescription>
            Required columns: <code className="text-xs">name, email, phone</code>. Optional: <code className="text-xs">company, source, status, notes</code>.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <label className="flex flex-col items-center justify-center border-2 border-dashed rounded-lg p-8 text-center hover:bg-muted/40 cursor-pointer transition-colors">
            <Upload className="size-6 text-muted-foreground mb-2" />
            <span className="font-medium">Click to upload a CSV</span>
            <span className="text-sm text-muted-foreground">Up to 500 rows</span>
            <input type="file" accept=".csv,text/csv" className="hidden" onChange={handleImport} disabled={busy || bulkMut.isPending} />
          </label>
        </CardContent>
      </Card>
    </div>
  );
}

function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let cur: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') inQuotes = false;
      else field += c;
    } else {
      if (c === '"') inQuotes = true;
      else if (c === ",") { cur.push(field); field = ""; }
      else if (c === "\n" || c === "\r") {
        if (field.length > 0 || cur.length > 0) { cur.push(field); rows.push(cur); }
        field = ""; cur = [];
        if (c === "\r" && text[i + 1] === "\n") i++;
      } else field += c;
    }
  }
  if (field.length > 0 || cur.length > 0) { cur.push(field); rows.push(cur); }
  return rows.filter((r) => r.some((v) => v.trim().length > 0));
}
