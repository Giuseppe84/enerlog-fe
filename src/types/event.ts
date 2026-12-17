// types/event.ts

// 1. Enum allineati al backend / Prisma
export const EVENT_SEVERITY_VALUES = ['INFO', 'SUCCESS', 'WARNING', 'CRITICAL'] as const

// 2. Modelli correlati minimi (adatta i campi extra in base ai tuoi types di Client e Practice)
export interface EventType {
  id: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;
  name: string;
  color: string;
  icon: string;
}

export interface EventClient {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  companyName?: string | null;
  email?: string | null;
  phone?: string | null;
}

export interface EventPractice {
  id: string;
  title?: string | null;
  code?: string | null;
  status?: string | null;
}

// 3. Modello Event base (risposta grezza / senza include)
export interface EventBase {
  id: string;
  createdAt: string;
  date: string;
  description: string | null;
  name: string;
  type: string;
  severity: EventSeverity;
  clientId: string;
  practiceId: string;
  eventTypeId: string | null;
}

// 4. Modello Event completo restituito dal controller (con DEFAULT_INCLUDES)
export interface EventItem extends EventBase {
  client?: EventClient | null;
  practice?: EventPractice | null;
  eventType?: EventType | null;
}

// 5. Payload per creazione (POST /api/event)
export interface CreateEventPayload {
  name: string;
  type: string;
  date?: string | Date;
  description?: string | null;
  severity?: EventSeverity;
  clientId: string;
  practiceId: string;
  eventTypeId?: string | null;
}

// 6. Payload per aggiornamento (PATCH / PUT /api/event/:id)
export interface UpdateEventPayload {
  name?: string;
  type?: string;
  date?: string | Date;
  description?: string | null;
  severity?: EventSeverity;
  clientId?: string;
  practiceId?: string;
  eventTypeId?: string | null;
}

// 7. Query params per filtri (GET /api/event e GET /api/practice/:practiceId/event)
export interface EventFilters {
  date?: string; // es. "2026-12-14"
  fromDate?: string; // ISO string o data
  toDate?: string; // ISO string o data
  clientId?: string;
  client?: string; // ricerca testuale su nome/cognome/ragione sociale
  practiceId?: string;
  eventTypeId?: string;
  tipologia?: string; // filtro su EventType.name
  type?: string; // filtro su Event.type
  name?: string; // filtro su Event.name
  severity?: EventSeverity;

}

// 8. Costanti / mappe utili per UI (badge, select, filtri)





export type EventSeverity = (typeof EVENT_SEVERITY_VALUES)[number]

export const EVENT_SEVERITY_LABELS: Record<EventSeverity, string> = {
  INFO: 'Informativo',
  SUCCESS: 'Positivo',
  WARNING: 'Attenzione',
  CRITICAL: 'Critico',
}

export interface EventType {
  id: string
  name: string
  color: string // es. "#3B82F6"
  icon: string // nome lucide, es. "MapPin"
  category: string
  severity: EventSeverity
}

export type EventTypeInput = Omit<EventType, 'id'>

export interface Event {
  id: string
  createdAt: string
  date: string
  name: string
  description?: string | null
  clientId: string
  practiceId: string
  eventTypeId?: string | null
  eventType?: EventType | null // presente se il server fa include: { eventType: true }
}