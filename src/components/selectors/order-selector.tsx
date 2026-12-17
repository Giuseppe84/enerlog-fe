"use client";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { fetchOrderOptions } from "@/api/invoices";
import type { OrderOption } from "@/types/invoice";

interface OrderSelectorProps {
    clientId: string;
    selected: OrderOption | null;
    onChange: (order: OrderOption | null) => void;
}

const euro = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" });
const date = (iso: string) => new Date(iso).toLocaleDateString("it-IT");

export function OrderSelector({ clientId, selected, onChange }: OrderSelectorProps) {
    const [open, setOpen] = useState(false);
    const [orders, setOrders] = useState<OrderOption[]>([]);
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

    // Ricarica a ogni apertura, così l'elenco è aggiornato
    useEffect(() => {
        if (!open) return;
        let active = true;
        setStatus("loading");
        setSearch("");
        fetchOrderOptions(clientId)
            .then((list) => {
                if (!active) return;
                setOrders(list);
                setStatus("ready");
            })
            .catch(() => {
                if (!active) return;
                setOrders([]);
                setStatus("error");
            });
        return () => {
            active = false;
        };
    }, [open, clientId]);

    const filtered = orders.filter((o) => o.code.toLowerCase().includes(search.trim().toLowerCase()));

    const select = (order: OrderOption) => {
        onChange(order);
        setOpen(false);
    };

    return (
        <div className="flex flex-wrap items-center gap-2">
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                    <Button type="button" variant="outline">
                        {selected ? `${selected.code} (${euro.format(Number(selected.totalAmount))})` : "Seleziona ordine"}
                    </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Seleziona ordine</DialogTitle>
                        <DialogDescription>Ordini del cliente scelto.</DialogDescription>
                    </DialogHeader>
                    <Input placeholder="Cerca per codice ordine..." value={search} onChange={(e) => setSearch(e.target.value)} />
                    <ScrollArea className="h-[320px] border rounded-md">
                        <div className="p-2 space-y-2">
                            {status === "ready" && filtered.map((order) => (
                                <button
                                    key={order.id}
                                    type="button"
                                    onClick={() => select(order)}
                                    aria-pressed={selected?.id === order.id}
                                    className="flex w-full items-center justify-between gap-3 rounded-lg border p-4 text-left hover:bg-accent aria-pressed:bg-accent"
                                >
                                    <span>
                                        <span className="block font-semibold">{order.code}</span>
                                        <span className="text-sm text-muted-foreground">{date(order.createdAt)}, {order.status}</span>
                                    </span>
                                    <span className="flex flex-col items-end gap-1">
                                        <span className="tabular-nums">{euro.format(Number(order.totalAmount))}</span>
                                        {(order._count?.invoices ?? 0) > 0 && <Badge variant="secondary">Già fatturato</Badge>}
                                    </span>
                                </button>
                            ))}
                            {(status !== "ready" || filtered.length === 0) && (
                                <div className="text-center py-8 text-muted-foreground">
                                    {status === "loading" && "Caricamento ordini..."}
                                    {status === "error" && "Impossibile caricare gli ordini. Chiudi e riapri."}
                                    {status === "ready" && "Nessun ordine trovato"}
                                </div>
                            )}
                        </div>
                    </ScrollArea>
                </DialogContent>
            </Dialog>
            {selected && (
                <Button type="button" variant="ghost" onClick={() => onChange(null)}>Rimuovi</Button>
            )}
        </div>
    );
}