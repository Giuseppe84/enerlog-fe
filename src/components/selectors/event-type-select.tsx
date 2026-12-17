"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Controller,
  FieldValues,
  Path,
  UseFormReturn,
} from "react-hook-form";
import { createEventType, fetchEventTypes } from "@/api/events";
import {
  EVENT_SEVERITY_LABELS,
  EVENT_SEVERITY_VALUES,
  type EventSeverity,
  type EventType,
} from "@/types/event";
import { EVENT_ICON_NAMES, EventIcon } from "@/lib/event-icons";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const NEW_TYPE_VALUE = "__new__";
const NONE_TYPE_VALUE = "__none__";

const COLOR_SWATCHES = [
  "#3B82F6",
  "#0EA5E9",
  "#14B8A6",
  "#22C55E",
  "#EAB308",
  "#F97316",
  "#EF4444",
  "#A855F7",
  "#EC4899",
  "#6B7280",
];

const EMPTY_NEW_TYPE = {
  name: "",
  category: "",
  severity: "INFO" as EventSeverity,
  color: COLOR_SWATCHES[0],
  icon: "Calendar",
};

function getErrorMessage(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: { error?: string } } };
  return (
    e?.response?.data?.error ??
    (err instanceof Error ? err.message : fallback)
  );
}

interface EventTypeSelectProps<TFieldValues extends FieldValues> {
  form: UseFormReturn<TFieldValues>;
  name: Path<TFieldValues>;
  label?: string;
  placeholder?: string;
  allowEmpty?: boolean;
  emptyLabel?: string;
  eventTypes?: EventType[];
  onTypeSelected?: (eventType: EventType | null) => void;
  onEventTypeCreated?: (eventType: EventType) => void;
}

export function EventTypeSelect<TFieldValues extends FieldValues>({
  form,
  name,
  label = "Tipologia evento",
  placeholder = "Seleziona una tipologia",
  allowEmpty = false,
  emptyLabel = "Nessuna tipologia",
  eventTypes = [],
  onTypeSelected,
  onEventTypeCreated,
}: EventTypeSelectProps<TFieldValues>) {
  const [fetchedTypes, setFetchedTypes] = useState<EventType[]>([]);
  const [localTypes, setLocalTypes] = useState<EventType[]>([]);
  const [loadingTypes, setLoadingTypes] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [creatingType, setCreatingType] = useState(false);
  const [newType, setNewType] = useState(EMPTY_NEW_TYPE);
  const [savingType, setSavingType] = useState(false);
  const [typeError, setTypeError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoadingTypes(true);
    setLoadError(null);

    fetchEventTypes()
      .then((types) => {
        if (!cancelled) {
          setFetchedTypes(Array.isArray(types) ? types : []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(
            getErrorMessage(
              err,
              "Impossibile caricare le tipologie dal database."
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

  const allTypes = useMemo(() => {
    const map = new Map<string, EventType>();
    [...eventTypes, ...fetchedTypes, ...localTypes].forEach((t) =>
      map.set(t.id, t)
    );
    return Array.from(map.values());
  }, [eventTypes, fetchedTypes, localTypes]);

  const grouped = useMemo(() => {
    const byCategory = new Map<string, EventType[]>();
    allTypes.forEach((t) => {
      const list = byCategory.get(t.category) ?? [];
      list.push(t);
      byCategory.set(t.category, list);
    });
    return Array.from(byCategory.entries())
      .sort(([a], [b]) => a.localeCompare(b, "it"))
      .map(
        ([category, types]) =>
          [
            category,
            types.sort((a, b) => a.name.localeCompare(b.name, "it")),
          ] as const
      );
  }, [allTypes]);

  const categories = useMemo(
    () => grouped.map(([category]) => category),
    [grouped]
  );

  const handleCreateType = async (onChange: (value: string | null) => void) => {
    setTypeError(null);
    const typeName = newType.name.trim();
    const category = newType.category.trim();

    if (!typeName || !category) {
      setTypeError("Compila nome e categoria della tipologia.");
      return;
    }

    setSavingType(true);
    try {
      const created = await createEventType({
        name: typeName,
        category,
        severity: newType.severity,
        color: newType.color,
        icon: newType.icon,
      });

      setLocalTypes((prev) => [...prev, created]);
      onEventTypeCreated?.(created);
      onChange(created.id);
      onTypeSelected?.(created);
      setCreatingType(false);
      setNewType(EMPTY_NEW_TYPE);
    } catch (err) {
      setTypeError(
        getErrorMessage(err, "Errore durante la creazione della tipologia.")
      );
    } finally {
      setSavingType(false);
    }
  };

  return (
    <Controller
      name={name}
      control={form.control}
      render={({ field, fieldState }) => {
        const currentValue =
          typeof field.value === "string" && field.value.length > 0
            ? field.value
            : allowEmpty
              ? NONE_TYPE_VALUE
              : "";

        const selectedType = allTypes.find((t) => t.id === field.value);

        const handleValueChange = (val: string) => {
          if (val === NEW_TYPE_VALUE) {
            setCreatingType(true);
            setTypeError(null);
            return;
          }

          setCreatingType(false);
          if (val === NONE_TYPE_VALUE) {
            field.onChange(null);
            onTypeSelected?.(null);
            return;
          }

          field.onChange(val);
          const picked = allTypes.find((t) => t.id === val) ?? null;
          onTypeSelected?.(picked);
        };

        return (
          <div className="space-y-2">
            <Label>{label}</Label>

            <Select
              value={currentValue}
              onValueChange={handleValueChange}
              disabled={loadingTypes}
            >
              <SelectTrigger className="w-[260px]">
                <SelectValue
                  placeholder={
                    loadingTypes ? "Caricamento tipologie..." : placeholder
                  }
                />
              </SelectTrigger>

              <SelectContent>
                {allowEmpty && (
                  <>
                    <SelectItem value={NONE_TYPE_VALUE}>
                      {emptyLabel}
                    </SelectItem>
                    <SelectSeparator />
                  </>
                )}

                {grouped.map(([category, types]) => (
                  <SelectGroup key={category}>
                    <SelectLabel>{category}</SelectLabel>
                    {types.map((et) => (
                      <SelectItem key={et.id} value={et.id}>
                        {et.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}

                <SelectSeparator />
                <SelectItem value={NEW_TYPE_VALUE}>
                  + Nuova tipologia…
                </SelectItem>
              </SelectContent>
            </Select>

            {selectedType && !creatingType && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span
                  className="flex h-5 w-5 items-center justify-center rounded-full text-white"
                  style={{ backgroundColor: selectedType.color }}
                >
                  <EventIcon
                    name={selectedType.icon}
                    className="h-3 w-3"
                  />
                </span>
                <span>
                  {selectedType.category} ·{" "}
                  {EVENT_SEVERITY_LABELS[selectedType.severity]}
                </span>
              </div>
            )}

            {creatingType && (
              <div
                className="space-y-3 rounded-md border bg-muted/30 p-3"
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    e.target instanceof HTMLInputElement
                  ) {
                    e.preventDefault();
                    void handleCreateType(field.onChange);
                  }
                }}
              >
                <p className="text-sm font-medium">Nuova tipologia di evento</p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor={`${String(name)}-new-type-name`}>
                      Nome *
                    </Label>
                    <Input
                      id={`${String(name)}-new-type-name`}
                      placeholder="Es. Collaudo impianto"
                      value={newType.name}
                      onChange={(e) =>
                        setNewType({ ...newType, name: e.target.value })
                      }
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor={`${String(name)}-new-type-category`}>
                      Categoria *
                    </Label>
                    <Input
                      id={`${String(name)}-new-type-category`}
                      list={`${String(name)}-event-type-categories`}
                      placeholder="Es. Generale, Fotovoltaico"
                      value={newType.category}
                      onChange={(e) =>
                        setNewType({ ...newType, category: e.target.value })
                      }
                    />
                    <datalist id={`${String(name)}-event-type-categories`}>
                      {categories.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`${String(name)}-new-type-severity`}>
                    Gravità
                  </Label>
                  <select
                    id={`${String(name)}-new-type-severity`}
                    value={newType.severity}
                    onChange={(e) =>
                      setNewType({
                        ...newType,
                        severity: e.target.value as EventSeverity,
                      })
                    }
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs"
                  >
                    {EVENT_SEVERITY_VALUES.map((sev) => (
                      <option key={sev} value={sev}>
                        {EVENT_SEVERITY_LABELS[sev]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label>Colore</Label>
                  <div className="flex flex-wrap items-center gap-2">
                    {COLOR_SWATCHES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        aria-label={`Colore ${c}`}
                        onClick={() => setNewType({ ...newType, color: c })}
                        className={`h-6 w-6 rounded-full border ${
                          newType.color.toLowerCase() === c.toLowerCase()
                            ? "ring-2 ring-ring ring-offset-2"
                            : ""
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                    <input
                      type="color"
                      aria-label="Colore personalizzato"
                      value={newType.color}
                      onChange={(e) =>
                        setNewType({
                          ...newType,
                          color: e.target.value.toUpperCase(),
                        })
                      }
                      className="h-7 w-9 cursor-pointer rounded border bg-background p-0.5"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Icona</Label>
                  <div className="grid max-h-28 grid-cols-8 gap-1 overflow-y-auto rounded-md border bg-background p-1">
                    {EVENT_ICON_NAMES.map((iconName) => (
                      <button
                        key={iconName}
                        type="button"
                        title={iconName}
                        aria-label={iconName}
                        aria-pressed={newType.icon === iconName}
                        onClick={() =>
                          setNewType({ ...newType, icon: iconName })
                        }
                        className={`flex h-8 w-8 items-center justify-center rounded ${
                          newType.icon === iconName
                            ? "text-white"
                            : "text-muted-foreground hover:bg-muted"
                        }`}
                        style={
                          newType.icon === iconName
                            ? { backgroundColor: newType.color }
                            : undefined
                        }
                      >
                        <EventIcon name={iconName} className="h-4 w-4" />
                      </button>
                    ))}
                  </div>
                </div>

                {typeError && (
                  <p className="text-sm text-destructive">{typeError}</p>
                )}

                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setCreatingType(false);
                      setNewType(EMPTY_NEW_TYPE);
                      setTypeError(null);
                    }}
                    disabled={savingType}
                  >
                    Annulla
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => void handleCreateType(field.onChange)}
                    disabled={savingType}
                  >
                    {savingType ? "Creazione..." : "Crea tipologia"}
                  </Button>
                </div>
              </div>
            )}

            {loadError && (
              <p className="text-xs text-destructive">{loadError}</p>
            )}

            {fieldState.error && (
              <p className="text-sm text-destructive">
                {fieldState.error.message}
              </p>
            )}
          </div>
        );
      }}
    />
  );
}