"use client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { dayLabel, euro, num, STATUS_LABELS } from "@/lib/finance";
import type { Movement } from "@/types/finance";

interface Props {
  rows: Movement[];
  loading?: boolean;
  onEdit?: (movement: Movement) => void;
  onDelete?: (movement: Movement) => void;
}

export function MovementTable({ rows, loading, onEdit, onDelete }: Props) {
  const actions = Boolean(onEdit || onDelete);
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Data</TableHead>
            <TableHead>Descrizione</TableHead>
            <TableHead>Conto</TableHead>
            <TableHead>Categoria</TableHead>
            <TableHead>Stato</TableHead>
            <TableHead className="text-right">Importo</TableHead>
            {actions && <TableHead className="w-32" />}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((m) => {
            const amount = num(m.amount);
            return (
              <TableRow key={m.id}>
                <TableCell className="whitespace-nowrap">{dayLabel(m.date)}</TableCell>
                <TableCell>
                  <span className="font-medium">{m.description}</span>
                  {(m.counterparty || m.client) && (
                    <span className="block text-xs text-muted-foreground">
                      {m.counterparty || m.client?.companyName || [m.client?.firstName, m.client?.lastName].filter(Boolean).join(" ")}
                    </span>
                  )}
                </TableCell>
                <TableCell>{m.account?.name ?? "-"}</TableCell>
                <TableCell>
                  {m.type === "TRANSFER" ? (
                    <Badge variant="outline">Giroconto</Badge>
                  ) : m.category ? (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: m.category.color ?? "#94a3b8" }} />
                      {m.category.name}
                    </span>
                  ) : (
                    "-"
                  )}
                </TableCell>
                <TableCell>
                  <Badge variant={m.status === "PENDING" ? "outline" : "secondary"}>{STATUS_LABELS[m.status]}</Badge>
                </TableCell>
                <TableCell
                  className={`text-right font-medium tabular-nums ${
                    m.type === "TRANSFER" ? "text-muted-foreground" : amount >= 0 ? "text-emerald-600" : "text-rose-600"
                  }`}
                >
                  {amount > 0 ? "+" : ""}{euro.format(amount)}
                </TableCell>
                {actions && (
                  <TableCell className="text-right">
                    {onEdit && m.type !== "TRANSFER" && (
                      <Button variant="ghost" size="sm" onClick={() => onEdit(m)}>Modifica</Button>
                    )}
                    {onDelete && (
                      <Button variant="ghost" size="sm" onClick={() => onDelete(m)}>Elimina</Button>
                    )}
                  </TableCell>
                )}
              </TableRow>
            );
          })}
          {!loading && rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={actions ? 7 : 6} className="text-center text-muted-foreground">
                Nessun movimento trovato. Prova un altro periodo o altri filtri.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}