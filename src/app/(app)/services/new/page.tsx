"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Briefcase } from "lucide-react";
import { toast } from "sonner";

import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/sidebar/app-sidebar";
import { Separator } from "@/components/ui/separator";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  UpdateServiceInput,
  createServiceSchema,
} from "@/validators/serviceSchema";
import { createOrUpdateService } from "@/api/services";

type ServiceInput = z.infer<typeof createServiceSchema>;

// Fuori dal componente: non viene ricreata a ogni render
const SERVICE_TYPES = [
  { label: "Generica", value: "GENERIC" },
  { label: "Conto termico", value: "CONTO_TERMICO" },
  { label: "Attestato prestazione energetica", value: "APE" },
  { label: "Pratica connessione fotovoltaico", value: "FV_CONNESSIONE" },
  { label: "Pratica metano", value: "PT_MET" },
  { label: "Pratica detrazione fiscale", value: "ENEA" },
  { label: "Calcolo energetico", value: "L10" },
  { label: "Progetto impianto elettrico", value: "PG_EL" },
  { label: "Progetto impianto climatizzazione", value: "PG_CL" },
] as const;

const EMPTY_SERVICE_FORM: ServiceInput = {
  name: "",
  code: "",
  type: "GENERIC",
  color: "#FFFFAA",
  description: "",
  category: "",
  image: "",
  icon: "",
  url: "",
  isActive: true,
  price: 100,
};

interface NewServicePageProps {
  /** Opzionale: se passi un servizio esistente in modalità modifica */
  initialService?: (Partial<ServiceInput> & { id?: string }) | null;
}

export default function NewServicePage({
  initialService = null,
}: NewServicePageProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const [saving, setSaving] = useState(false);

  const isEdit = Boolean(initialService?.id);

  const form = useForm<ServiceInput>({
    resolver: zodResolver(createServiceSchema) as any,
    defaultValues: initialService
      ? ({ ...EMPTY_SERVICE_FORM, ...initialService } as ServiceInput)
      : EMPTY_SERVICE_FORM,
    mode: "onBlur",
  });

  const watchedValues = form.watch();

  useEffect(() => {
    if (!initialService) return;
    form.reset({ ...EMPTY_SERVICE_FORM, ...initialService } as ServiceInput);
  }, [initialService, form]);

  const onSubmit: SubmitHandler<UpdateServiceInput> = async (values) => {
    setSaving(true);
    try {
      const res = await createOrUpdateService({
        ...values,
        id: initialService?.id,
        works: [],
        createdAt: "",
        updatedAt: "",
      });

      toast.success("Servizio salvato con successo", {
        description: "I dati del servizio sono stati salvati correttamente.",
      });

      const targetId = (res as any)?.service?.id ?? initialService?.id;
      router.push(targetId ? `/services/${targetId}` : "/services");
    } catch (error) {
      console.error("Error saving service:", error);
      toast.error(t("clients.error.error"), {
        description: t("clients.error.clientError"),
      });
      setSaving(false);
    }
  };

  const selectedTypeLabel =
    SERVICE_TYPES.find((item) => item.value === watchedValues.type)?.label ??
    "—";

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
                  <BreadcrumbLink href="/services">Servizi</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>
                    {isEdit ? "Modifica servizio" : "Nuovo servizio"}
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        <div className="mx-auto w-full max-w-6xl space-y-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                {isEdit ? "Modifica servizio" : "Nuovo servizio"}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Configura i dettagli, la categoria, il prezzo e l&apos;aspetto
                del servizio.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/services")}
              disabled={saving}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Torna ai servizi
            </Button>
          </div>

          <form onSubmit={form.handleSubmit(onSubmit as any)} noValidate>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* Colonna principale */}
              <div className="space-y-6 lg:col-span-2">
                {/* Informazioni generali */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">
                      Informazioni generali
                    </CardTitle>
                    <CardDescription>
                      Nome, codice identificativo, tipologia e descrizione del
                      servizio.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Controller
                        name="name"
                        control={form.control}
                        render={({ field, fieldState }) => (
                          <div className="space-y-2">
                            <Label htmlFor="service-name">Nome *</Label>
                            <Input
                              id="service-name"
                              {...field}
                              value={field.value ?? ""}
                              className={
                                fieldState.error ? "border-destructive" : ""
                              }
                            />
                            {fieldState.error && (
                              <p className="text-sm text-destructive">
                                {fieldState.error.message}
                              </p>
                            )}
                          </div>
                        )}
                      />

                      <Controller
                        name="code"
                        control={form.control}
                        render={({ field, fieldState }) => (
                          <div className="space-y-2">
                            <Label htmlFor="service-code">Codice *</Label>
                            <Input
                              id="service-code"
                              {...field}
                              value={field.value ?? ""}
                              className={
                                fieldState.error ? "border-destructive" : ""
                              }
                            />
                            {fieldState.error && (
                              <p className="text-sm text-destructive">
                                {fieldState.error.message}
                              </p>
                            )}
                          </div>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Controller
                        name="type"
                        control={form.control}
                        render={({ field, fieldState }) => {
                          const selected = SERVICE_TYPES.find(
                            (item) => item.value === field.value,
                          );
                          return (
                            <div className="space-y-2">
                              <Label htmlFor="service-type">Tipo</Label>
                              <Select
                                name={field.name}
                                value={field.value ?? ""}
                                onValueChange={(value) =>
                                  field.onChange(value ?? "")
                                }
                              >
                                <SelectTrigger
                                  id="service-type"
                                  ref={field.ref}
                                  onBlur={field.onBlur}
                                  aria-invalid={!!fieldState.error}
                                  className={`w-full ${
                                    fieldState.error ? "border-destructive" : ""
                                  }`}
                                >
                                  <SelectValue placeholder="Seleziona un tipo">
                                    {selected?.label}
                                  </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectGroup>
                                    <SelectLabel>Tipo di servizio</SelectLabel>
                                    {SERVICE_TYPES.map((item) => (
                                      <SelectItem
                                        key={item.value}
                                        value={item.value}
                                      >
                                        {item.label}
                                      </SelectItem>
                                    ))}
                                  </SelectGroup>
                                </SelectContent>
                              </Select>
                              {fieldState.error && (
                                <p className="text-sm text-destructive">
                                  {fieldState.error.message}
                                </p>
                              )}
                            </div>
                          );
                        }}
                      />

                      <Controller
                        name="category"
                        control={form.control}
                        render={({ field, fieldState }) => (
                          <div className="space-y-2">
                            <Label htmlFor="service-category">Categoria</Label>
                            <Input
                              id="service-category"
                              {...field}
                              value={field.value ?? ""}
                              className={
                                fieldState.error ? "border-destructive" : ""
                              }
                            />
                            {fieldState.error && (
                              <p className="text-sm text-destructive">
                                {fieldState.error.message}
                              </p>
                            )}
                          </div>
                        )}
                      />
                    </div>

                    <Controller
                      name="description"
                      control={form.control}
                      render={({ field, fieldState }) => (
                        <div className="space-y-2">
                          <Label htmlFor="service-description">
                            Descrizione
                          </Label>
                          <Input
                            id="service-description"
                            {...field}
                            value={field.value ?? ""}
                            className={
                              fieldState.error ? "border-destructive" : ""
                            }
                          />
                          {fieldState.error && (
                            <p className="text-sm text-destructive">
                              {fieldState.error.message}
                            </p>
                          )}
                        </div>
                      )}
                    />
                  </CardContent>
                </Card>

                {/* Prezzo e stato */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Prezzo e stato</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Controller
                        name="price"
                        control={form.control}
                        render={({ field, fieldState }) => (
                          <div className="space-y-2">
                            <Label htmlFor="service-price">Prezzo (€)</Label>
                            <Input
                              id="service-price"
                              type="number"
                              step="0.01"
                              min={0}
                              value={field.value ?? ""}
                              onChange={(e) =>
                                field.onChange(
                                  e.target.value === ""
                                    ? ""
                                    : Number(e.target.value),
                                )
                              }
                              onBlur={field.onBlur}
                              className={
                                fieldState.error ? "border-destructive" : ""
                              }
                            />
                            {fieldState.error && (
                              <p className="text-sm text-destructive">
                                {fieldState.error.message}
                              </p>
                            )}
                          </div>
                        )}
                      />

                      <Controller
                        name="isActive"
                        control={form.control}
                        render={({ field, fieldState }) => (
                          <div className="flex items-end pb-2">
                            <label
                              htmlFor="service-active"
                              className="flex cursor-pointer items-center gap-2 text-sm font-medium"
                            >
                              <Checkbox
                                id="service-active"
                                checked={!!field.value}
                                onCheckedChange={(checked) =>
                                  field.onChange(Boolean(checked))
                                }
                                className={
                                  fieldState.error ? "border-destructive" : ""
                                }
                              />
                              Servizio attivo
                            </label>
                            {fieldState.error && (
                              <p className="text-sm text-destructive">
                                {fieldState.error.message}
                              </p>
                            )}
                          </div>
                        )}
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Aspetto e risorse */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">
                      Aspetto e risorse
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Controller
                        name="color"
                        control={form.control}
                        render={({ field, fieldState }) => (
                          <div className="space-y-2">
                            <Label htmlFor="service-color">Colore</Label>
                            <div className="flex items-center gap-2">
                              <Input
                                id="service-color"
                                {...field}
                                value={field.value ?? ""}
                                className={
                                  fieldState.error ? "border-destructive" : ""
                                }
                              />
                              <span
                                className="h-9 w-9 shrink-0 rounded-md border"
                                style={{
                                  backgroundColor:
                                    field.value || "transparent",
                                }}
                                aria-hidden="true"
                              />
                            </div>
                            {fieldState.error && (
                              <p className="text-sm text-destructive">
                                {fieldState.error.message}
                              </p>
                            )}
                          </div>
                        )}
                      />

                      <Controller
                        name="icon"
                        control={form.control}
                        render={({ field, fieldState }) => (
                          <div className="space-y-2">
                            <Label htmlFor="service-icon">Icona</Label>
                            <Input
                              id="service-icon"
                              {...field}
                              value={field.value ?? ""}
                              className={
                                fieldState.error ? "border-destructive" : ""
                              }
                            />
                            {fieldState.error && (
                              <p className="text-sm text-destructive">
                                {fieldState.error.message}
                              </p>
                            )}
                          </div>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Controller
                        name="image"
                        control={form.control}
                        render={({ field, fieldState }) => (
                          <div className="space-y-2">
                            <Label htmlFor="service-image">Immagine</Label>
                            <Input
                              id="service-image"
                              {...field}
                              value={field.value ?? ""}
                              className={
                                fieldState.error ? "border-destructive" : ""
                              }
                            />
                            {fieldState.error && (
                              <p className="text-sm text-destructive">
                                {fieldState.error.message}
                              </p>
                            )}
                          </div>
                        )}
                      />

                      <Controller
                        name="url"
                        control={form.control}
                        render={({ field, fieldState }) => (
                          <div className="space-y-2">
                            <Label htmlFor="service-url">URL</Label>
                            <Input
                              id="service-url"
                              {...field}
                              value={field.value ?? ""}
                              className={
                                fieldState.error ? "border-destructive" : ""
                              }
                            />
                            {fieldState.error && (
                              <p className="text-sm text-destructive">
                                {fieldState.error.message}
                              </p>
                            )}
                          </div>
                        )}
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Note */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Note</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Controller
                      name={"notes" as any}
                      control={form.control}
                      render={({ field, fieldState }) => (
                        <div className="space-y-2">
                          <Label htmlFor="service-notes">Note</Label>
                          <Input
                            id="service-notes"
                            {...field}
                            value={field.value ?? ""}
                            className={
                              fieldState.error ? "border-destructive" : ""
                            }
                          />
                          {fieldState.error && (
                            <p className="text-sm text-destructive">
                              {fieldState.error.message}
                            </p>
                          )}
                        </div>
                      )}
                    />
                  </CardContent>
                </Card>
              </div>

              {/* Colonna laterale: riepilogo e azioni */}
              <div className="space-y-6 lg:sticky lg:top-6 lg:h-fit">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Briefcase className="h-4 w-4 text-primary" />
                      Riepilogo servizio
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <dl className="space-y-2.5 text-sm">
                      <div className="flex justify-between gap-3">
                        <dt className="text-muted-foreground">Nome</dt>
                        <dd className="truncate font-medium">
                          {watchedValues.name || "Nuovo servizio"}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-muted-foreground">Codice</dt>
                        <dd className="font-medium">
                          {watchedValues.code || "—"}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-muted-foreground">Tipo</dt>
                        <dd className="truncate font-medium">
                          {selectedTypeLabel}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-muted-foreground">Prezzo</dt>
                        <dd className="font-medium">
                          {watchedValues.price !== undefined &&
                          watchedValues.price !== null &&
                          String(watchedValues.price) !== ""
                            ? `€ ${Number(watchedValues.price).toLocaleString(
                                "it-IT",
                                {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                },
                              )}`
                            : "—"}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-muted-foreground">Stato</dt>
                        <dd>
                          <Badge
                            variant={
                              watchedValues.isActive ? "secondary" : "outline"
                            }
                          >
                            {watchedValues.isActive ? "Attivo" : "Non attivo"}
                          </Badge>
                        </dd>
                      </div>
                    </dl>

                    <Separator />

                    <div className="flex flex-col gap-2">
                      <Button type="submit" disabled={saving}>
                        {saving ? "Salvataggio..." : "Salva servizio"}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        disabled={saving}
                        onClick={() => router.push("/services")}
                      >
                        Annulla
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </form>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
