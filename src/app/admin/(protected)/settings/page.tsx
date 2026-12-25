import { getAdminSettings } from "@/modules/settings/admin-queries";
import { AdminSettingsForm } from "@/modules/settings/components/admin-settings-form";

export default async function AdminSettingsPage() {
  const settings = await getAdminSettings();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
          Business Settings
        </h1>
        <p className="text-sm text-muted-foreground">
          Configure property profile, owner contact details, map coordinates,
          and billing defaults.
        </p>
      </div>

      <AdminSettingsForm settings={settings} />
    </div>
  );
}
