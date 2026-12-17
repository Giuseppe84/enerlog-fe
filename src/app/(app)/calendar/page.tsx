"use client";

import { AppSidebar } from "@/components/sidebar/app-sidebar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"




import {
  type ComponentProps,
  type ComponentRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import FullCalendar, { type EventInput } from "@fullcalendar/react";
import themePlugin from "@fullcalendar/react/themes/pulse";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import interactionPlugin from "@fullcalendar/react/interaction";
import itLocale from "@fullcalendar/react/locales/it";
import {
  createOrUpdateEvent,
  fetchEventTypes,
  fetchEvents,
} from "@/api/events";
import type { EventType } from "@/types/event";
import { EventIcon } from "@/lib/event-icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type FullCalendarInstance = ComponentRef<typeof FullCalendar>;
type FullCalendarProps = ComponentProps<typeof FullCalendar>;

type DateClickArg = Parameters<NonNullable<FullCalendarProps["dateClick"]>>[0];
type DateSelectArg = Parameters<NonNullable<FullCalendarProps["select"]>>[0];
type EventClickArg = Parameters<NonNullable<FullCalendarProps["eventClick"]>>[0];
type EventDropArg = Parameters<NonNullable<FullCalendarProps["eventDrop"]>>[0];
type DatesSetArg = Parameters<NonNullable<FullCalendarProps["datesSet"]>>[0];

type CalendarViewMode = "dayGridMonth" | "timeGridWeek" | "timeGridDay";

export interface CalendarEventItem {
  id: string;
  title: string;
  start: string;
  end?: string | null;
  description?: string | null;
  practiceId: string;
  clientId: string;
  eventTypeId?: string | null;
  eventType?: EventType | null;
}

export interface DraftEventRange {
  start: string;
  end?: string | null;
  allDay?: boolean;
}

function getErrorMessage(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: { error?: string } } };
  return (
    e?.response?.data?.error ??
    (err instanceof Error ? err.message : fallback)
  );
}

function normalizeArray<T>(res: unknown): T[] {
  if (Array.isArray(res)) return res as T[];
  if (res && typeof res === "object") {
    const obj = res as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data as T[];
    if (Array.isArray(obj.events)) return obj.events as T[];
    if (Array.isArray(obj.eventTypes)) return obj.eventTypes as T[];
    if (Array.isArray(obj.items)) return obj.items as T[];
  }
  return [];
}

function mapRawEvent(raw: Record<string, unknown>): CalendarEventItem {
  const startRaw =
    (raw.start as string | Date | undefined) ??
    (raw.date as string | Date | undefined) ??
    new Date().toISOString();
  const endRaw = (raw.end as string | Date | null | undefined) ?? null;

  return {
    id: String(raw.id ?? ""),
    title: String(raw.title ?? raw.name ?? "Evento senza titolo"),
    start: startRaw instanceof Date ? startRaw.toISOString() : String(startRaw),
    end:
      endRaw instanceof Date
        ? endRaw.toISOString()
        : endRaw
          ? String(endRaw)
          : null,
    description:
      typeof raw.description === "string" ? raw.description : null,
    practiceId: String(raw.practiceId ?? ""),
    clientId: String(raw.clientId ?? ""),
    eventTypeId:
      typeof raw.eventTypeId === "string"
        ? raw.eventTypeId
        : ((raw.eventType as EventType | undefined)?.id ?? null),
    eventType: (raw.eventType as EventType | null | undefined) ?? null,
  };
}

export default function CalendarioPage() {
  const calendarRef = useRef<FullCalendarInstance | null>(null);
  const [mounted, setMounted] = useState(false);

  const [view, setView] = useState<CalendarViewMode>("timeGridWeek");
  const [currentRange, setCurrentRange] = useState<{
    start: string;
    end: string;
  } | null>(null);
  const [events, setEvents] = useState<CalendarEventItem[]>([]);
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [loadingTypes, setLoadingTypes] = useState(true);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [draftRange, setDraftRange] = useState<DraftEventRange | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEventItem | null>(
    null
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  // Carica una sola volta le tipologie di evento per associare colori e icone
  useEffect(() => {
    let cancelled = false;
    setLoadingTypes(true);

    fetchEventTypes()
      .then((res) => {
        if (!cancelled) {
          setEventTypes(normalizeArray<EventType>(res));
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            getErrorMessage(
              err,
              "Impossibile caricare le tipologie di evento."
            )
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingTypes(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const loadEventsForRange = useCallback(
    async (rangeStartIso: string, rangeEndIso: string) => {
      setLoadingEvents(true);
      setError(null);
      try {
        const res = await fetchEvents({
          start: rangeStartIso,
          end: rangeEndIso,
        });
        const items = normalizeArray<Record<string, unknown>>(res).map(
          mapRawEvent
        );
        setEvents(items);
      } catch (err) {
        setError(
          getErrorMessage(
            err,
            "Errore durante il caricamento degli eventi nell'intervallo."
          )
        );
      } finally {
        setLoadingEvents(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!currentRange) return;
    void loadEventsForRange(currentRange.start, currentRange.end);
  }, [currentRange, loadEventsForRange]);

  const refreshCurrentRange = useCallback(async () => {
    if (!currentRange) return;
    await loadEventsForRange(currentRange.start, currentRange.end);
  }, [currentRange, loadEventsForRange]);

  const handleDatesSet = useCallback((arg: DatesSetArg) => {
    const startIso = arg.start.toISOString();
    const endIso = arg.end.toISOString();
    setView(arg.view.type as CalendarViewMode);
    setCurrentRange((prev) =>
      prev && prev.start === startIso && prev.end === endIso
        ? prev
        : { start: startIso, end: endIso }
    );
  }, []);

  const changeView = useCallback((nextView: CalendarViewMode) => {
    setView(nextView);
    calendarRef.current?.getApi().changeView(nextView);
  }, []);

  const handleToday = useCallback(() => {
    calendarRef.current?.getApi().today();
  }, []);

  const handlePrev = useCallback(() => {
    calendarRef.current?.getApi().prev();
  }, []);

  const handleNext = useCallback(() => {
    calendarRef.current?.getApi().next();
  }, []);

  const fcEvents: EventInput[] = useMemo(() => {
    const typeMap = new Map(eventTypes.map((t) => [t.id, t]));
    return events.map((ev) => {
      const type =
        ev.eventType ?? (ev.eventTypeId ? typeMap.get(ev.eventTypeId) : null);
      const color = type?.color ?? "#3B82F6";
      return {
        id: ev.id,
        title: ev.title,
        start: ev.start,
        end: ev.end ?? undefined,
        backgroundColor: color,
        borderColor: color,
        textColor: "#FFFFFF",
        extendedProps: {
          rawEvent: ev,
          eventType: type,
          color,
        },
      };
    });
  }, [events, eventTypes]);

  const handleDateClick = useCallback((arg: DateClickArg) => {
    setSelectedEvent(null);
    setDraftRange({
      start: arg.date.toISOString(),
      end: null,
      allDay: arg.allDay,
    });
  }, []);

  const handleSelect = useCallback((arg: DateSelectArg) => {
    setSelectedEvent(null);
    setDraftRange({
      start: arg.start.toISOString(),
      end: arg.end.toISOString(),
      allDay: arg.allDay,
    });
  }, []);

  const handleEventClick = useCallback((arg: EventClickArg) => {
    const rawEvent = arg.event.extendedProps.rawEvent as
      | CalendarEventItem
      | undefined;
    if (rawEvent) {
      setDraftRange(null);
      setSelectedEvent(rawEvent);
    }
  }, []);

  const handleEventDrop = useCallback(
    async (arg: EventDropArg) => {
      const rawEvent = arg.event.extendedProps.rawEvent as
        | CalendarEventItem
        | undefined;
      if (!rawEvent || !arg.event.start) return;

      const nextStartIso = arg.event.start.toISOString();
      const nextEndIso = arg.event.end ? arg.event.end.toISOString() : null;

      setEvents((prev) =>
        prev.map((item) =>
          item.id === rawEvent.id
            ? { ...item, start: nextStartIso, end: nextEndIso }
            : item
        )
      );

      try {
        await createOrUpdateEvent(rawEvent.id, {
          practiceId: rawEvent.practiceId,
          clientId: rawEvent.clientId,
          name: rawEvent.title,
          date: nextStartIso,
          description: rawEvent.description ?? null,
          eventTypeId: rawEvent.eventTypeId ?? rawEvent.eventType?.id ?? null,
        });
      } catch (err) {
        arg.revert();
        setError(
          getErrorMessage(err, "Impossibile aggiornare la data dell'evento.")
        );
      }
    },
    []
  );

  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      if (
        typeof event.message === "string" &&
        event.message.includes("ResizeObserver loop")
      ) {
        event.stopImmediatePropagation();
      }
    };
    window.addEventListener("error", onError);
    return () => window.removeEventListener("error", onError);
  }, []);

  return (
        <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-[orientation=vertical]:h-4"
            />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="#">
                    Calendario
                  </BreadcrumbLink>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>
    <div className="space-y-4 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Calendario</h1>
          <p className="text-sm text-muted-foreground">
            Visualizzazione giornaliera, settimanale e mensile degli eventi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={handlePrev}>
            Precedente
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={handleToday}>
            Oggi
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={handleNext}>
            Successivo
          </Button>

          <div className="ml-1 inline-flex rounded-md border bg-muted/40 p-0.5">
            <Button
              type="button"
              variant={view === "timeGridDay" ? "default" : "ghost"}
              size="sm"
              onClick={() => changeView("timeGridDay")}
            >
              Giorno
            </Button>
            <Button
              type="button"
              variant={view === "timeGridWeek" ? "default" : "ghost"}
              size="sm"
              onClick={() => changeView("timeGridWeek")}
            >
              Settimana
            </Button>
            <Button
              type="button"
              variant={view === "dayGridMonth" ? "default" : "ghost"}
              size="sm"
              onClick={() => changeView("dayGridMonth")}
            >
              Mese
            </Button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </div>
      )}

      <Card className="overflow-hidden border bg-card text-card-foreground shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between border-b bg-muted/20 py-3">
          <CardTitle className="text-base font-medium">
            {loadingEvents || loadingTypes
              ? "Aggiornamento pianificazione..."
              : "Pianificazione"}
          </CardTitle>
          {currentRange && (
            <span className="text-xs text-muted-foreground">
              {events.length} {events.length === 1 ? "evento" : "eventi"}{" "}
              nell&apos;intervallo
            </span>
          )}
        </CardHeader>
        <CardContent className="p-3 md:p-5">
          {mounted ? (
            <FullCalendar
              ref={calendarRef}
              plugins={[
                themePlugin,
                dayGridPlugin,
                timeGridPlugin,
                interactionPlugin,
              ]}
              initialView={view}
              locale={itLocale}
              firstDay={1}
              height="auto"
              headerToolbar={{
                left: "",
                center: "title",
                right: "",
              }}
              slotMinTime="00:00:00"
              slotMaxTime="24:00:00"
              scrollTime="07:00:00"
              slotDuration="00:30:00"
              allDaySlot={true}
              editable={true}
              selectable={true}
              unselectAuto={true}
              nowIndicator={true}
              dayMaxEvents={3}
              events={fcEvents}
              datesSet={handleDatesSet}
              dateClick={handleDateClick}
              select={handleSelect}
              eventClick={handleEventClick}
              eventDrop={handleEventDrop}
              eventDidMount={(info) => {
                const color =
                  (info.event.extendedProps.color as string | undefined) ??
                  info.event.backgroundColor;
                if (color) {
                  info.el.style.setProperty("background-color", color, "important");
                  info.el.style.setProperty("border-color", color, "important");
                  info.el.style.setProperty("color", "#FFFFFF", "important");
                }
              }}
              eventContent={(arg) => {
                const type = arg.event.extendedProps.eventType as
                  | EventType
                  | undefined;
                const color =
                  (arg.event.extendedProps.color as string | undefined) ??
                  type?.color ??
                  "#3B82F6";

                return (
                  <div
                    className="flex w-full items-center gap-1.5 overflow-hidden rounded-[inherit] px-1.5 py-1 text-white"
                    style={{ backgroundColor: color }}
                  >
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-sm bg-black/20">
                      <EventIcon
                        name={type?.icon ?? "Calendar"}
                        className="h-3 w-3 text-white"
                      />
                    </span>
                    {arg.timeText && (
                      <span className="shrink-0 text-[10px] font-semibold opacity-90">
                        {arg.timeText}
                      </span>
                    )}
                    <span className="truncate text-xs font-medium leading-tight">
                      {arg.event.title}
                    </span>
                  </div>
                );
              }}
            />
          ) : (
            <div className="h-[520px] animate-pulse rounded-md bg-muted/40" />
          )}
        </CardContent>
      </Card>

      {void draftRange}
      {void selectedEvent}
      {void refreshCurrentRange}
    </div>
        </SidebarInset>
    </SidebarProvider>
  );
}