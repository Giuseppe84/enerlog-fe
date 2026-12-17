"use client"
import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { updatePracticeStatus } from "@/api/practices"
import type { Practice, PracticeStatus } from "@/types/practices"

export const STATUS_ORDER: PracticeStatus[] = [
  "DRAFT",
  "PLANNED",
  "IN_PROGRESS",
  "SUSPENDED",
  "COMPLETED",
  "CANCELLED",
]

export const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Bozza",
  PLANNED: "Pianificata",
  IN_PROGRESS: "In corso",
  SUSPENDED: "Sospesa",
  COMPLETED: "Completata",
  CANCELLED: "Annullata",
}

export const STATUS_BG: Record<string, string> = {
  DRAFT: "bg-gray-500",
  PLANNED: "bg-blue-500",
  IN_PROGRESS: "bg-yellow-500",
  SUSPENDED: "bg-orange-500",
  COMPLETED: "bg-green-500",
  CANCELLED: "bg-red-500",
}

export default function PracticeStatusCard({
  practice,
  onChanged,
}: {
  practice: Practice
  onChanged: () => Promise<void> | void
}) {
  const [pending, setPending] = useState<PracticeStatus | null>(null)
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
      await updatePracticeStatus(practice.id, { status: pending, note: note.trim() || undefined })
      await onChanged()
      close()
    } catch (e) {
      console.error(e)
      setError("Impossibile aggiornare lo stato. Riprova.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Stato della pratica</CardTitle>
        <CardDescription>Clicca uno stato per cambiarlo. Ti verrà chiesta una conferma.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Stato della pratica">
          {STATUS_ORDER.map((s) => {
            const selected = practice.status === s
            return (
              <Button
                key={s}
                type="button"
                aria-pressed={selected}
                variant={selected ? "default" : "outline"}
                className={selected ? `${STATUS_BG[s]} border-transparent text-white hover:opacity-90` : ""}
                onClick={() => !selected && setPending(s)}
              >
                {STATUS_LABELS[s]}
              </Button>
            )
          })}
        </div>
      </CardContent>

      <Dialog open={!!pending} onOpenChange={(open) => !open && close()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cambia stato</DialogTitle>
            <DialogDescription>
              Da “{STATUS_LABELS[practice.status] ?? practice.status}” a “{pending ? STATUS_LABELS[pending] : ""}”.
              Il cambio verrà registrato nella timeline.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="status-note">Nota (facoltativa)</Label>
            <Textarea
              id="status-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Motivo del cambio, riferimenti…"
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