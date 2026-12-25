import { getAdminExpenses } from "@/modules/expenses/admin-queries";
import { AdminExpensesManager } from "@/modules/expenses/components/admin-expenses-manager";
import { getAdminRooms } from "@/modules/rooms/admin-queries";
import { getAdminSettings } from "@/modules/settings/admin-queries";

export default async function AdminExpensesPage() {
  const [expenses, settings, rooms] = await Promise.all([
    getAdminExpenses(),
    getAdminSettings(),
    getAdminRooms(),
  ]);

  const categories =
    settings.expenseCategories.length > 0
      ? settings.expenseCategories
      : ["Maintenance", "Electricity", "Water", "Cleaning", "Taxes", "Other"];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
          Expenses
        </h1>
        <p className="text-sm text-muted-foreground">
          Track property operating expenses, categories, and optional receipt
          attachments.
        </p>
      </div>

      <AdminExpensesManager
        expenses={expenses}
        categories={categories}
        rooms={rooms}
      />
    </div>
  );
}
