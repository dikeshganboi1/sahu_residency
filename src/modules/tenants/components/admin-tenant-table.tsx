"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Archive, ArchiveRestore, Eye, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { archiveTenantAction } from "../admin-actions";
import type { AdminTenant } from "../types";

export function AdminTenantTable({ tenants }: { tenants: AdminTenant[] }) {
  const [search, setSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);

  const filteredTenants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tenants.filter((t) => {
      if (!showArchived && t.isArchived) return false;
      if (!q) return true;
      return (
        t.fullName.toLowerCase().includes(q) ||
        t.phone.toLowerCase().includes(q) ||
        (t.activeRoom?.roomNumber.toLowerCase().includes(q) ?? false)
      );
    });
  }, [tenants, search, showArchived]);

  function handleArchive(id: string, isArchived: boolean) {
    setFeedback(null);
    startTransition(async () => {
      const res = await archiveTenantAction(id, isArchived);
      if (!res.ok) setFeedback(res.error ?? "Unable to update archive state.");
    });
  }

  return (
    <div className="space-y-4">
      <Card className="bg-card">
        <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search name, phone, or room #..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <Switch
              checked={showArchived}
              onCheckedChange={setShowArchived}
            />
            Show Archived
          </label>
        </CardContent>
      </Card>

      {feedback && (
        <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {feedback}
        </p>
      )}

      <Card className="bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tenant</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Assigned Room</TableHead>
              <TableHead>Documents</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredTenants.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="py-10 text-center text-sm text-muted-foreground"
                >
                  No tenants found. Add a tenant record to get started.
                </TableCell>
              </TableRow>
            ) : (
              filteredTenants.map((tenant) => (
                <TableRow
                  key={tenant.id}
                  className={tenant.isArchived ? "opacity-60" : ""}
                >
                  <TableCell>
                    <div>
                      <p className="font-medium text-foreground">
                        {tenant.fullName}
                      </p>
                      {tenant.email && (
                        <p className="text-xs text-muted-foreground">
                          {tenant.email}
                        </p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">{tenant.phone}</TableCell>
                  <TableCell>
                    {tenant.activeRoom ? (
                      <Badge className="bg-status-available text-white">
                        Room {tenant.activeRoom.roomNumber}
                      </Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        No active room
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {tenant.documents.length} file
                    {tenant.documents.length === 1 ? "" : "s"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Link
                        href={`/admin/tenants/${tenant.id}`}
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                        })}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View / Edit
                      </Link>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isPending}
                        onClick={() =>
                          handleArchive(tenant.id, !tenant.isArchived)
                        }
                      >
                        {tenant.isArchived ? (
                          <>
                            <ArchiveRestore className="h-3.5 w-3.5" />
                            Restore
                          </>
                        ) : (
                          <>
                            <Archive className="h-3.5 w-3.5" />
                            Archive
                          </>
                        )}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
