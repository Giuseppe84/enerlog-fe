import { useState, useEffect, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { fetchPropertiesBySubject } from "@/api/properties";
import { Property } from "@/types/property";
import { Subject } from "@/types/subject";
import { PropertyFormModal } from "@/components/forms/PropertyFormModal";
import { Button } from "@/components/ui/button";
import { Building2, Plus } from "lucide-react";

interface PropertySelectorProps {
  onSelectProperty: (property: Property) => void;
  subject?: Subject | null;
  selectedPropertyId?: string | number | null;
  skipCloseOnSelect?: boolean;
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function extractProperties(res: unknown): Property[] {
  if (Array.isArray(res)) return res;
  if (res && typeof res === "object") {
    const obj = res as { data?: unknown };
    if (Array.isArray(obj.data)) return obj.data;
    if (obj.data && typeof obj.data === "object") {
      const nested = (obj.data as { data?: unknown }).data;
      if (Array.isArray(nested)) return nested;
    }
  }
  return [];
}

function belongsToSubject(property: Property, subjectId: string | number): boolean {
  const target = String(subjectId);
  const p = property as Property & {
    subjectId?: string | number | null;
    ownerId?: string | number | null;
    subject?: { id?: string | number | null } | null;
    subjects?: Array<{ id?: string | number | null }>;
  };

  if (p.subjectId != null && String(p.subjectId) === target) return true;
  if (p.ownerId != null && String(p.ownerId) === target) return true;
  if (p.subject?.id != null && String(p.subject.id) === target) return true;
  if (Array.isArray(p.subjects) && p.subjects.some((s) => String(s?.id) === target)) {
    return true;
  }

  // Se l'endpoint /subjects/:id/properties ha già filtrato e non include campi di relazione espliciti
  return p.subjectId == null && p.ownerId == null && p.subject == null && !Array.isArray(p.subjects);
}

function highlight(text: string, search: string) {
  const trimmed = search.trim();
  if (!trimmed) return text;

  const regex = new RegExp(`(${escapeRegExp(trimmed)})`, "gi");
  const parts = text.split(regex);

  return parts.map((part, i) =>
    part.toLowerCase() === trimmed.toLowerCase() ? (
      <span key={i} className="rounded bg-yellow-200 font-semibold dark:bg-yellow-500/30">
        {part}
      </span>
    ) : (
      part
    )
  );
}

export const PropertySelector: React.FC<PropertySelectorProps> = ({
  onSelectProperty,
  subject,
  selectedPropertyId,
}) => {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [newPropertyModalOpen, setNewPropertyModalOpen] = useState(false);

  const subjectId = subject?.id;

  useEffect(() => {
    if (!subjectId) {
      setProperties([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    fetchPropertiesBySubject(subjectId)
      .then((res) => {
        if (cancelled) return;
        const list = extractProperties(res).filter((p) => belongsToSubject(p, subjectId));
        setProperties(list);
      })
      .catch((error) => {
        console.error("Errore nel caricamento degli immobili del soggetto:", error);
        if (!cancelled) setProperties([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [subjectId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return properties;

    return properties.filter((property) => {
      const p = property as Property & {
        municipality?: string | null;
        cadastralSheet?: string | null;
        cadastralParcel?: string | null;
        name?: string | null;
      };
      const searchable = [
        p.name,
        p.address,
        p.city,
        p.municipality,
        p.cadastralSheet,
        p.cadastralParcel,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(q);
    });
  }, [properties, search]);

  const subjectLabel =
    subject?.companyName ||
    [subject?.firstName, subject?.lastName].filter(Boolean).join(" ").trim();

  if (!subjectId) {
    return (
      <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
        Seleziona prima un soggetto per visualizzare e scegliere i suoi immobili associati.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 rounded-md border bg-muted/30 px-3 py-2 text-xs">
        <span className="flex items-center gap-2 font-medium text-foreground">
          <Building2 className="h-4 w-4 text-muted-foreground" />
          Immobili associati a {subjectLabel || `#${subjectId}`}
        </span>
        <span className="text-muted-foreground">{properties.length} disponibili</span>
      </div>

      <Input
        placeholder="Cerca per indirizzo, comune o dati catastali..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <ScrollArea className="h-[320px] rounded-md border">
        <div className="space-y-2 p-2">
          {loading ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              Caricamento immobili associati...
            </div>
          ) : (
            filtered.map((property) => {
              const isSelected =
                selectedPropertyId != null && String(property.id) === String(selectedPropertyId);
              const p = property as Property & {
                name?: string | null;
                cadastralSheet?: string | null;
                cadastralParcel?: string | null;
              };

              return (
                <button
                  key={property.id}
                  type="button"
                  onClick={() => onSelectProperty(property)}
                  className={`flex w-full items-start justify-between gap-4 rounded-lg border p-4 text-left transition-colors hover:bg-accent ${
                    isSelected ? "border-primary bg-primary/5" : ""
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="text-sm font-medium">
                      {highlight(p.address || p.name || `Immobile #${property.id}`, search)}
                    </div>
                    {property.city && (
                      <div className="text-xs text-muted-foreground">
                        Comune: {highlight(property.city, search)}
                      </div>
                    )}
                    {(p.cadastralSheet || p.cadastralParcel) && (
                      <div className="text-xs text-muted-foreground">
                        Foglio {p.cadastralSheet ?? "—"} · Particella {p.cadastralParcel ?? "—"}
                      </div>
                    )}
                  </div>
                </button>
              );
            })
          )}

          {!loading && filtered.length === 0 && (
            <div className="py-8 text-center text-sm text-muted-foreground">
              Nessun immobile associato trovato
            </div>
          )}

          <Button
            type="button"
            variant="ghost"
            className="w-full gap-2 border border-dashed text-muted-foreground"
            onClick={() => setNewPropertyModalOpen(true)}
          >
            <Plus className="h-4 w-4" /> Aggiungi immobile al soggetto
          </Button>
        </div>

        <PropertyFormModal
          open={newPropertyModalOpen}
          setIsOpen={setNewPropertyModalOpen}
          property={null}
         // defaultSubjectId={subjectId}
          setProperty={(property: Property) => {
            if (!property) return;
            setProperties((prev) => [...prev, property]);
            onSelectProperty(property);
            setNewPropertyModalOpen(false);
          }}
        />
      </ScrollArea>
    </div>
  );
};