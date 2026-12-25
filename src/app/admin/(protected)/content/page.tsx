import { getAdminFaqs, getAdminSettings } from "@/modules/settings/admin-queries";
import { AdminContentManager } from "@/modules/settings/components/admin-content-manager";

export default async function AdminContentPage() {
  const [settings, faqs] = await Promise.all([
    getAdminSettings(),
    getAdminFaqs(),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
          Website Content, Gallery &amp; FAQs
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage public copy, property gallery photographs, and published FAQs.
        </p>
      </div>

      <AdminContentManager settings={settings} faqs={faqs} />
    </div>
  );
}
