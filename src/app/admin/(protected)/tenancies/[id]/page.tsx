import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getAdminTenancyById } from "@/modules/tenancies/admin-queries";
import { AdminTenancyDetail } from "@/modules/tenancies/components/admin-tenancy-detail";

export default async function AdminTenancyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const tenancy = await getAdminTenancyById(id);

  if (!tenancy) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          href="/admin/tenancies"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Tenancies
        </Link>
      </div>
      <AdminTenancyDetail tenancy={tenancy} />
    </div>
  );
}
