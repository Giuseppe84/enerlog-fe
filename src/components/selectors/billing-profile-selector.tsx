"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { createBillingProfile, fetchBillingProfiles } from "@/api/invoices";
import type { BillingProfile } from "@/types/invoice";
import type { Client } from "@/types/client";

const FIELDS = [
    ["name", "Nome del profilo *"], ["companyName", "Ragione sociale"],
    ["firstName", "Nome"], ["lastName", "Cognome"],
    ["taxId", "Codice fiscale"], ["vatNumber", "Partita IVA"],
    ["address", "Indirizzo *"], ["city", "Città *"],
    ["postalCode", "CAP *"], ["province", "Provincia *"],
    ["country", "Nazione"], ["email", "Email"],
    ["pecEmail", "PEC"], ["sdiCode", "Codice SDI"],
] as const;
const REQUIRED = ["name", "address", "city", "postalCode", "province"] as const;

type Draft = Record<(typeof FIELDS)[number][0], string>;

// Precompila il profilo con l'anagrafica del cliente
function fromClient(client: Client): Draft {
    const c = client as unknown as Record<string, string | null | undefined>;
    const legal = c.type === "LEGAL";
    const pick = (legalValue?: string | null, value?: string | null) => (legal && legalValue) || value || "";
    const fullName = [c.firstName, c.lastName].filter(Boolean).join(" ");

    return {
        name: (legal ? c.companyName : fullName) || "Principale",
        companyName: c.companyName ?? "",
        firstName: c.firstName ?? "",
        lastName: c.lastName ?? "",
        taxId: pick(c.legalTaxCode, c.taxCode),
        vatNumber: c.vatNumber ?? "",
        address: pick([c.legalAddress, c.legalCivicNumber].filter(Boolean).join(" "), c.address),
        city: pick(c.legalCity, c.city),
        postalCode: pick(c.legalPostalCode, c.zip),
        province: pick(c.legalProvince, c.province),
        country: pick(c.legalCountry, c.country) || "IT",
        email: c.email ?? "",
        pecEmail: c.pecEmail ?? "",
        sdiCode: c.sdiCode ?? "",
    };
}

interface Props {
    client: Client;
    value: string;
    onChange: (profileId: string) => void;
}

export function BillingProfileSelector({ client, value, onChange }: Props) {
    const [profiles, setProfiles] = useState<BillingProfile[]>([]);
    const [open, setOpen] = useState(false);
    const [draft, setDraft] = useState<Draft | null>(null); // se presente, mostra il form
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        setLoading(true);
        setLoadError(false);
        onChange("");
        fetchBillingProfiles(client.id)
            .then((list) => {
                if (!active) return;
                setProfiles(list);
                const preferred = list.find((p) => p.isDefault) ?? list[0];
                if (preferred) onChange(preferred.id);
                else {
                    // nessun profilo: apre subito la creazione
                    setDraft(fromClient(client));
                    setOpen(true);
                }
            })
            .catch(() => active && setLoadError(true))
            .finally(() => active && setLoading(false));
        return () => {
            active = false;
        };
        // onChange è escluso per non ricaricare a ogni render
    }, [client.id]);

    const selected = profiles.find((p) => p.id === value);

    const openModal = () => {
        setError("");
        setDraft(profiles.length ? null : fromClient(client));
        setOpen(true);
    };

    // Nessun <form>: l'invio risalirebbe al form della fattura
    const save = async () => {
        if (!draft) return;
        if (REQUIRED.some((f) => !draft[f].trim())) return setError("Compila i campi con l'asterisco.");
        setSaving(true);
        setError("");
        try {
            const data = Object.fromEntries(
                Object.entries(draft).map(([k, v]) => [k, v.trim() || null]),
            ) as unknown as Draft;
            const profile = await createBillingProfile({ ...data, clientId: client.id });
            setProfiles((list) => [...list, profile]);
            onChange(profile.id);
            setOpen(false);
        } catch (err: any) {
            setError(err.response?.data?.message ?? "Salvataggio del profilo non riuscito. Riprova.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="grid gap-1.5 text-sm">
            <span className="font-medium">Profilo di fatturazione</span>
            <Button type="button" variant="outline" className="justify-start" disabled={loading || loadError} onClick={openModal}>
                {loading ? "Caricamento..." : selected?.name ?? "Seleziona o crea un profilo"}
            </Button>
            {loadError && <p role="alert" className="text-destructive">Impossibile caricare i profili. Riseleziona il cliente.</p>}

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>{draft ? "Nuovo profilo di fatturazione" : "Profili di fatturazione"}</DialogTitle>
                        <DialogDescription>
                            {draft ? "Dati presi dal cliente: controllali e modificali se serve." : "Scegli l'intestazione della fattura."}
                        </DialogDescription>
                    </DialogHeader>

                    {draft ? (
                        <>
                            <div className="grid gap-3 sm:grid-cols-2">
                                {FIELDS.map(([key, label]) => (
                                    <label key={key} className="grid gap-1 text-sm font-medium">
                                        {label}
                                        <Input value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} />
                                    </label>
                                ))}
                            </div>
                            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                            <div className="flex justify-end gap-2">
                                <Button type="button" variant="outline" onClick={() => (profiles.length ? setDraft(null) : setOpen(false))}>
                                    Annulla
                                </Button>
                                <Button type="button" disabled={saving} onClick={save}>
                                    {saving ? "Salvataggio..." : "Salva profilo"}
                                </Button>
                            </div>
                        </>
                    ) : (
                        <div className="space-y-2">
                            {profiles.map((p) => (
                                <button
                                    key={p.id}
                                    type="button"
                                    aria-pressed={p.id === value}
                                    onClick={() => {
                                        onChange(p.id);
                                        setOpen(false);
                                    }}
                                    className="block w-full rounded-lg border p-4 text-left hover:bg-accent aria-pressed:bg-accent"
                                >
                                    <span className="block font-semibold">{p.name}</span>
                                    <span className="text-sm text-muted-foreground">
                                        {p.address}, {p.postalCode} {p.city} ({p.province})
                                    </span>
                                </button>
                            ))}
                            <Button type="button" variant="outline" onClick={() => setDraft(fromClient(client))}>
                                Nuovo profilo
                            </Button>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}