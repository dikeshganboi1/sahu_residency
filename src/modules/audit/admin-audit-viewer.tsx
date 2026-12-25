"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
import { formatIstDate } from "@/lib/date-ist";

export interface AdminAuditLogRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
}

export function AdminAuditViewer({ logs }: { logs: AdminAuditLogRow[] }) {
  const [entityFilter, setEntityFilter] = useState("ALL");
  const [actionSearch, setActionSearch] = useState("");

  const entityTypes = useMemo(() => {
    return Array.from(new Set(logs.map((l) => l.entityType))).sort();
  }, [logs]);

  const filtered = useMemo(() => {
    const q = actionSearch.trim().toLowerCase();
    return logs.filter((l) => {
      if (entityFilter !== "ALL" && l.entityType !== entityFilter) return false;
      if (!q) return true;
      return (
        l.action.toLowerCase().includes(q) ||
        l.entityId.toLowerCase().includes(q)
      );
    });
  }, [logs, entityFilter, actionSearch]);

  return (
    <div className="space-y-4">
      <Card className="bg-card">
        <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Filter by action or entity ID..."
              value={actionSearch}
              onChange={(e) => setActionSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select
            value={entityFilter}
            onValueChange={(val) => setEntityFilter(val ?? "ALL")}
          >
            <SelectTrigger className="w-48">
              <SelectValue placeholder="All Entities" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Entities</SelectItem>
              {entityTypes.map((et) => (
                <SelectItem key={et} value={et}>
                  {et}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card className="bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Timestamp (IST)</TableHead>
              <TableHead>Entity</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Entity ID</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="py-10 text-center text-sm text-muted-foreground"
                >
                  No audit logs found.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatIstDate(log.createdAt)}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{log.entityType}</Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs font-medium">
                    {log.action}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {log.entityId}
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
