"use client"

import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { createOrUpdateEvent } from "@/api/events"
import type { EventType } from "@/types/event"
import { EventTypeSelect } from "@/components/selectors/event-type-select"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

interface CreateEventModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  practiceId: string
  clientId: string
  eventTypes?: EventType[]
  onCreated?: () => void | Promise<void>
  onEventTypeCreated?: (eventType: EventType) => void
}

interface EventFormValues {
  eventTypeId: string | null
  name: string
  date: string
  description: string
}

function toDatetimeLocalValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`
}

function getErrorMessage(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: { error?: string } } }
  return e?.response?.data?.error ?? (err instanceof Error ? err.message : fallback)
}

export function CreateEventModal({
  open,
  onOpenChange,
  practiceId,
  clientId,
  eventTypes = [],
  onCreated,
  onEventTypeCreated,
}: CreateEventModalProps) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const form = useForm<EventFormValues>({
    defaultValues: {
      eventTypeId: null,
      name: "",
      date: toDatetimeLocalValue(new Date()),
      description: "",
    },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        eventTypeId: null,
        name: "",
        date: toDatetimeLocalValue(new Date()),
        description: "",
      })
      setError(null)
    }
  }, [open, form])

  const onSubmit = async (values: EventFormValues) => {
    setError(null)

    if (!values.name.trim()) {
      setError("Inserisci il titolo dell'evento.")
      return
    }
    if (!clientId) {
      setError("Impossibile determinare il cliente/soggetto associato alla pratica.")
      return
    }

    setSubmitting(true)
    try {
      await createOrUpdateEvent(null, {
        practiceId,
        clientId,
        name: values.name.trim(),
        date: new Date(values.date).toISOString(),
        description: values.description.trim() ? values.description.trim() : null,
        eventTypeId: values.eventTypeId || null,
      })

      onOpenChange(false)
      await onCreated?.()
    } catch (err) {
      setError(getErrorMessage(err, "Errore durante il salvataggio."))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Nuovo evento</DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <EventTypeSelect
            form={form}
            name="eventTypeId"
            label="Tipologia"
            allowEmpty
            eventTypes={eventTypes}
            onEventTypeCreated={onEventTypeCreated}
            onTypeSelected={(type) => {
              if (type && !form.getValues("name")?.trim()) {
                form.setValue("name", type.name, { shouldValidate: true })
              }
            }}
          />

          <div className="space-y-1.5">
            <Label htmlFor="event-name">Titolo / Nome evento *</Label>
            <Input
              id="event-name"
              placeholder="Es. Sopralluogo tecnico o invio pratica"
              {...form.register("name", { required: "Inserisci il titolo dell'evento." })}
            />
            {form.formState.errors.name && (
              <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="event-date">Data e ora *</Label>
            <Input
              id="event-date"
              type="datetime-local"
              {...form.register("date", { required: true })}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="event-description">Note / Descrizione</Label>
            <Textarea
              id="event-description"
              rows={3}
              placeholder="Dettagli opzionali..."
              {...form.register("description")}
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Annulla
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Salvataggio..." : "Crea evento"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}