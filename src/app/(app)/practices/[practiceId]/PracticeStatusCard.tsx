"use client"
import { useState } from "react"
import { Check } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { updatePracticeStatus } from "@/api/practices"
import type { Practice } from "@/types/practices"

export const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Bozza",
  PENDING: "In corso",
  APPROVED: "Approvata",
  REJECTED: "Rifiutata",
}

export const CT_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Bozza",
  READY_TO_SUBMIT: "Pronta all'invio",
  SUBMITTED: "Inviata",
  UNDER_REVIEW: "In istruttoria",
  APPROVED: "Approvata",
  PAID: "Liquidata",
  REJECTED: "Rifiutata",
}

// Percorso "normale" mostrato nello stepper (REJECTED è fuori percorso)
const GENERIC_STEPS = ["DRAFT", "PENDING", "APPROVED"]
const CT_STEPS = ["DRAFT", "READY_TO_SUBMIT", "SUBMITTED", "UNDER_REVIEW", "APPROVED", "PAID"]

function Stepper({ steps, labels, current }: { steps: string[]; labels: Record<string, string>; current: number }) {
  return (
    <ol className="flex w-full items-start">
      {steps.map((s, i) => {
        const done = current > i
        const active = current === i
        return (
          <li key={s} className="relative flex flex-1 flex-col items-center gap-2 text-center">
            {i > 0 && (
              <div className={`absolute left-[-50%] right-[50%] top-4 h-0.5 ${current >= i ? "bg-primary" : "bg-muted"}`} />
            )}
            <div
              className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-medium ${
                done
                  ? "border-primary bg-primary text-primary-foreground"
                  : active
                    ? "border-primary bg-background text-primary"
                    : "border-muted bg-background text-muted-foreground"
              }`}
            >
              {done ? <Check className="h-4 w-4" /> : i + 1}
            </div>
            <span className={`text-xs ${active ? "font-semibold" : "text-muted-foreground"}`}>{labels[s]}</span>
          </li>
        )
      })}
    </ol>
  )
}

type Pending = { field: "status" | "ctStatus"; value: string }

export default function PracticeStatusCard({
  practice,
  onChanged,
}: {
  practice: Practice
  onChanged: () => Promise<void> | void
}) {
  const isCT = !!practice.ctPractice
  const steps = isCT ? CT_STEPS : GENERIC_STEPS
  const labels = isCT ? CT_STATUS_LABELS : STATUS_LABELS
  const currentKey = isCT ? practice.ctPractice!.status : practice.status
  const current = steps.indexOf(currentKey)
  const rejected = currentKey === "REJECTED"

  const [pending, setPending] = useState<Pending | null>(null)
  const [note, setNote] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const close = () => {
    setPending(null)
    setNote("")
    setError(null)
  }

  const confirm = async () => {
    if (!pending) return
    setSaving(true)
    setError(null)
    try {
      await updatePracticeStatus(practice.id, {
        [pending.field]: pending.value,
        note: note.trim() || undefined,
      })
      await onChanged()
      close()
    } catch (e) {
      console.error(e)
      setError("Impossibile aggiornare lo stato. Riprova.")
    } finally {
      setSaving(false)
    }
  }

  const oldLabel = pending
    ? pending.field === "status"
      ? STATUS_LABELS[practice.status]
      : CT_STATUS_LABELS[practice.ctPractice?.status ?? ""]
    : ""
  const newLabel = pending
    ? (pending.field === "status" ? STATUS_LABELS : CT_STATUS_LABELS)[pending.value]
    : ""

  return (
    <Card>
      <CardHeader>
        <CardTitle>Stato della pratica</CardTitle>
        <CardDescription>
          {rejected
            ? "La pratica è stata rifiutata."
            : isCT
              ? "Avanzamento della pratica Conto Termico"
              : "Avanzamento della pratica"}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <Stepper steps={steps} labels={labels} current={rejected ? -1 : current} />

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Stato pratica</Label>
            <Select
              value={practice.status}
              onValueChange={(v) => v !== practice.status && setPending({ field: "status", value: v })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(STATUS_LABELS).map(([k, label]) => (
                  <SelectItem key={k} value={k}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {isCT && (
            <div className="space-y-2">
              <Label>Stato Conto Termico</Label>
              <Select
                value={practice.ctPractice!.status}
                onValueChange={(v) =>
                  v !== practice.ctPractice!.status && setPending({ field: "ctStatus", value: v })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(CT_STATUS_LABELS).map(([k, label]) => (
                    <SelectItem key={k} value={k}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
      </CardContent>

      <Dialog open={!!pending} onOpenChange={(open) => !open && close()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cambia stato</DialogTitle>
            <DialogDescription>
              Da “{oldLabel}” a “{newLabel}”. Il cambio verrà registrato nella timeline.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="status-note">Nota (facoltativa)</Label>
            <Textarea
              id="status-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Motivo del cambio, riferimenti, protocollo…"
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={close} disabled={saving}>
              Annulla
            </Button>
            <Button onClick={confirm} disabled={saving}>
              {saving ? "Salvataggio…" : "Conferma"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}