import type { CreateEventPayload, EventFilters, EventItem, UpdateEventPayload ,EventType, EventTypeInput } from "@/types/event"

import api from "./axiosInstance"

export const fetchPracticeEvents = async (
  filters: EventFilters = {}
): Promise<EventItem[]> => {
  const { practiceId, ...restFilters } = filters

  const params = Object.fromEntries(
    Object.entries(restFilters).filter(
      ([, v]) => v !== "" && v !== undefined && v !== null
    )
  )

  const endpoint = practiceId
    ? `/practices/${encodeURIComponent(practiceId)}/events`
    : "/events"

  const response = await api.get<EventItem[]>(endpoint, { params })
  return response.data
}


export const fetchEvents = async (filters: EventFilters = {}): Promise<EventItem[]> => {
  const params = Object.fromEntries(
    Object.entries(filters).filter(
      ([, v]) => v !== "" && v !== undefined && v !== null
    )
  )

  const response = await api.get<EventItem[]>("/events", { params })
  return response.data
}

export const createEvent = async (payload: CreateEventPayload): Promise<EventItem> => {
  const response = await api.post<EventItem>("/events", payload)
  return response.data
}

export const updateEvent = async (
  id: string,
  payload: UpdateEventPayload
): Promise<EventItem> => {
  const response = await api.put<EventItem>(`/events/${encodeURIComponent(id)}`, payload)
  return response.data
}

export const createOrUpdateEvent = async (
  id: string | null,
  event: CreateEventPayload | UpdateEventPayload
): Promise<EventItem> => {
  const response = id
    ? await api.put<EventItem>(`/events/${encodeURIComponent(id)}`, event)
    : await api.post<EventItem>("/events", event)
  return response.data
}

export const createEventType = async (data: EventTypeInput): Promise<EventType> => {
  // Stessa convenzione del tuo controller eventi: il corpo è { data: {...} }
  const response = await api.post('/event-type', { data })
  return response.data
}

export const fetchEventTypes = async (): Promise<EventType[]> => {
  const response = await api.get('/event-type')
  return response.data
}

