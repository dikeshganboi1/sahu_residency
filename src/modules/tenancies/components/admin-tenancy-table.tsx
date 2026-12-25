"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Eye, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPaiseToINR } from "@/lib/format";
import type { AdminTenancy } from "../types";

const STATUS_BADGE_MAP: Record<AdminTenancy["status"], string> = {
  active: "bg-status-available text-white",
  upcoming: "bg-status-pending text-white",
  ended: "bg-secondary text-secondary-foreground",
};

export function AdminTenancyTable({
  tenancies,
}: {
  tenancies: AdminTenancy[];
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tenancies.filter((t) => {
      if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.roomNumber.toLowerCase().includes(q) ||
        t.roomTitle.toLowerCase().includes(q) ||
        t.tenantName.toLowerCase().includes(q) ||
        t.tenantPhone.toLowerCase().includes(q)
      );
    });
  }, [tenancies, search, statusFilter]);

  return (
    <div className="space-y-4">
      <Card className="bg-card">
        <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search room or tenant..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select
            value={statusFilter}
            onValueChange={(val) => setStatusFilter(val ?? "ALL")}
          >
            <SelectTrigger className="w-44">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="upcoming">Upcoming</SelectItem>
              <SelectItem value="ended">Ended</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card className="bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Room</TableHead>
              <TableHead>Tenant</TableHead>
              <TableHead>Agreed Rent</TableHead>
              <TableHead>Start Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="py-10 text-center text-sm text-muted-foreground"
                >
                  No tenancies found. Create a tenancy to assign a tenant to a
                  room.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>
                    <p className="font-medium text-foreground">
                      Room {t.roomNumber}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {t.roomTitle}
                    </p>
                  </TableCell>
                  <TableCell>
                    <p className="font-medium text-foreground">
                      {t.tenantName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {t.tenantPhone}
                    </p>
                  </TableCell>
                  <TableCell className="font-medium">
                    {formatPaiseToINR(t.agreedRentPaise)}
                  </TableCell>
                  <TableCell className="text-sm">
                    {new Date(t.startDate).toLocaleDateString("en-IN")}
                  </TableCell>
                  <TableCell>
                    <Badge
                      className={`${STATUS_BADGE_MAP[t.status]} capitalize`}
                    >
                      {t.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Link
                      href={`/admin/tenancies/${t.id}`}
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                      })}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Manage
                    </Link>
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
