"use client"
import { useMemo, useState } from "react"
import { Circle, Euro, FileText, Flag, Phone, Plus, RefreshCw, Send, StickyNote, Users } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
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
import { createPracticeEvent } from "@/api/practices"
import type { Practice, PracticeEvent, PracticeEventType } from "@/types/practices"

type ItemType = PracticeEventType | "CREATED"

const EVENT_TYPES: Record<ItemType, { label: string; icon: React.ElementType }> = {
  NOTE: { label: "Nota", icon: StickyNote },
  CALL: { label: "Telefonata", icon: Phone },
  MEETING: { label: "Incontro", icon: Users },
  DOCUMENT: { label: "Documento", icon: FileText },
  SUBMISSION: { label: "Invio", icon: Send },
  PAYMENT: { label: "Pagamento", icon: Euro },
  STATUS_CHANGE: { label: "Cambio stato", icon: RefreshCw },
  OTHER: { label: "Altro", icon: Circle },
  CREATED: { label: "Creazione", icon: Flag },
}

// Il cambio stato lo registra il server: non è selezionabile a mano
const SELECTABLE: PracticeEventType[] = ["NOTE", "CALL", "MEETING", "DOCUMENT", "SUBMISSION", "PAYMENT", "OTHER"]

const nowLocal = () => {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 16)
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString("it-IT", { dateStyle: "medium", timeStyle: "short" })

type Item = {
  id: string
  type: ItemType
  title: string
  description?: string | null
  occurredAt: string
  author?: string
}

const authorName = (e: PracticeEvent) =>
  e.createdBy ? `${e.createdBy.firstName ?? ""} ${e.createdBy.lastName ?? ""}`.trim() || undefined : undefined

export default function PracticeTimeline({
  practice,
  events,
  onAdded,
}: {
  practice: Practice
  events: PracticeEvent[]
  onAdded: () => Promise<void> | void
}) {
  const [open, setOpen] = useState(false)
  const [type, setType] = useState<PracticeEventType>("NOTE")
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [occurredAt, setOccurredAt] = useState(nowLocal())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const items: Item[] = useMemo(() => {
    const list: Item[] = events.map((e) => ({
      id: e.id,
      type: e.type,
      title: e.title,
      description: e.description,
      occurredAt: e.occurredAt,
      author: authorName(e),
    }))
    list.push({ id: "created", type: "CREATED", title: "Pratica creata", occurredAt: practice.createdAt })
    return list.sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime())
  }, [events, practice.createdAt])

  const reset = () => {
    setType("NOTE")
    setTitle("")
    setDescription("")
    setOccurredAt(nowLocal())
    setError(null)
  }

  const submit = async () => {
    if (!title.trim()) {
      setError("Inserisci un titolo.")
      return
    }
    setSaving(true)
    setError(null)
    try {
      await createPracticeEvent(practice.id, {
        type,
        title: title.trim(),
        description: description.trim() || undefined,
        occurredAt: new Date(occurredAt).toISOString(),
      })
      await onAdded()
      setOpen(false)
      reset()
    } catch (e) {
      console.error(e)
      setError("Impossibile salvare l'evento. Riprova.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between space-y-0">
        <div className="space-y-1.5">
          <CardTitle>Timeline</CardTitle>
          <CardDescription>Storia della pratica, dal più recente</CardDescription>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Aggiungi evento
        </Button>
      </CardHeader>
      <CardContent>
        <ol className="relative ml-4 border-l">
          {items.map((item) => {
            const Icon = EVENT_TYPES[item.type]?.icon ?? Circle
            return (
              <li key={item.id} className="relative mb-6 ml-6 last:mb-0">
                <span className="absolute -left-10 flex h-8 w-8 items-center justify-center rounded-full border bg-background">
                  <Icon className="h-4 w-4 text-muted-foreground" />
                </span>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-medium">{item.title}</p>
                  <time className="text-xs text-muted-foreground">{formatDate(item.occurredAt)}</time>
                </div>
                {item.description && (
                  <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{item.description}</p>
                )}
                <p className="mt-1 text-xs text-muted-foreground">
                  {EVENT_TYPES[item.type]?.label}
                  {item.author ? `, ${item.author}` : ""}
                </p>
              </li>
            )
          })}
        </ol>
      </CardContent>

      <Dialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o)
          if (!o) reset()
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nuovo evento</DialogTitle>
            <DialogDescription>Registra un fatto rilevante nella storia della pratica.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Tipo</Label>
                <Select value={type} onValueChange={(v) => setType(v as PracticeEventType)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SELECTABLE.map((k) => (
                      <SelectItem key={k} value={k}>
                        {EVENT_TYPES[k].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="event-date">Data e ora</Label>
                <Input
                  id="event-date"
                  type="datetime-local"
                  value={occurredAt}
                  onChange={(e) => setOccurredAt(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-title">Titolo</Label>
              <Input
                id="event-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Es. Documentazione consegnata al cliente"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-description">Dettagli (facoltativi)</Label>
              <Textarea
                id="event-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>
              Annulla
            </Button>
            <Button onClick={submit} disabled={saving}>
              {saving ? "Salvataggio…" : "Aggiungi evento"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}