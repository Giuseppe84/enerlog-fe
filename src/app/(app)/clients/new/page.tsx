"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslation } from "react-i18next";
import CodiceFiscale from "codice-fiscale-js";
import { format } from "date-fns";
import { Calendar as CalendarIcon, ArrowLeft, Building2, User } from "lucide-react";
import { toast } from "sonner";
import type { Client, ClientPayload } from "@/types/client";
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
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Calendar as DatePicker } from "@/components/ui/calendar";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import CitySearch from "@/components/fields/city-search";
import { CountrySelector } from "@/components/selectors/country-selector";
import { LEGAL_FORMS } from "@/data/legal-forms";
import { clientSchema } from "@/validators/clientSchema";
import { createOrUpdateClient } from "@/api/clients";

type ClientFormValues = z.infer<typeof clientSchema> & {
  sdiCode?: string;
  legalForm?: string;
  reaNumber?: string;
  chamberCode?: string;
  pecEmail?: string;
  legalAddress?: string;
  legalCivicNumber?: string;
  legalPostalCode?: string;
  legalCity?: string;
  legalProvince?: string;
  legalCountry?: string;
};

interface NewClientPageProps {
  /** Opzionale: se passi un id/dati in modalità modifica */
  initialClient?: Partial<ClientFormValues> | null;
}

export default function NewClientPage({ initialClient = null }: NewClientPageProps) {
  const router = useRouter();
  const { t } = useTranslation();

  const [country, setCountry] = useState(initialClient?.country || "IT");
  const [saving, setSaving] = useState(false);

  const isEdit = Boolean(initialClient?.id);

  const form = useForm<ClientFormValues>({
    resolver: zodResolver(clientSchema) as any,
    defaultValues: {
      id: initialClient?.id ?? undefined,
      type: initialClient?.type ?? "PHYSICAL",
      firstName: initialClient?.firstName ?? "",
      lastName: initialClient?.lastName ?? "",
      gender: initialClient?.gender ?? "",
      birthProvince: initialClient?.birthProvince ?? "",
      birthPlace: initialClient?.birthPlace ?? "",
      birthDate: initialClient?.birthDate ?? undefined,
      country: initialClient?.country ?? "IT",
      zip: initialClient?.zip ?? "",
      province: initialClient?.province ?? "",
      city: initialClient?.city ?? "",
      address: initialClient?.address ?? "",
      companyName: initialClient?.companyName ?? "",
      taxCode: initialClient?.taxCode ?? "",
      vatNumber: initialClient?.vatNumber ?? "",
      email: initialClient?.email ?? "",
      phone: initialClient?.phone ?? "",
      sdiCode: initialClient?.sdiCode ?? "",
      legalForm: initialClient?.legalForm ?? "",
      reaNumber: initialClient?.reaNumber ?? "",
      chamberCode: initialClient?.chamberCode ?? "",
      pecEmail: initialClient?.pecEmail ?? "",
      legalAddress: initialClient?.legalAddress ?? "",
      legalCivicNumber: initialClient?.legalCivicNumber ?? "",
      legalPostalCode: initialClient?.legalPostalCode ?? "",
      legalCity: initialClient?.legalCity ?? "",
      legalProvince: initialClient?.legalProvince ?? "",
      legalCountry: initialClient?.legalCountry ?? "IT",
    },
    mode: "onBlur",
  });

  const personType = form.watch("type");
  const taxCodeValue = form.watch("taxCode");
  const watchedValues = form.watch();

  // Calcolo automatico dati anagrafici da Codice Fiscale (persona fisica)
  useEffect(() => {
    if (personType !== "PHYSICAL") return;
    if (!taxCodeValue || taxCodeValue.length !== 16) return;

    try {
      const cf = new CodiceFiscale(taxCodeValue);
      if (cf.isValid()) {
        form.setValue("birthDate", cf.birthday.toISOString(), { shouldDirty: true });
        form.setValue("gender", cf.gender, { shouldDirty: true });
        form.setValue("birthPlace", cf.birthplace.nome, { shouldDirty: true });
        form.setValue("birthProvince", cf.birthplace.prov, { shouldDirty: true });
      }
    } catch {
      // Codice fiscale non ancora valido o incompleto
    }
  }, [personType, taxCodeValue, form]);

  // Sincronizza initialClient se cambia
  useEffect(() => {
    if (!initialClient) return;
    setCountry(initialClient.country || "IT");
    form.reset({
      id: initialClient.id ?? undefined,
      type: initialClient.type ?? "PHYSICAL",
      firstName: initialClient.firstName ?? "",
      lastName: initialClient.lastName ?? "",
      gender: initialClient.gender ?? "",
      birthProvince: initialClient.birthProvince ?? "",
      birthPlace: initialClient.birthPlace ?? "",
      birthDate: initialClient.birthDate ?? undefined,
      country: initialClient.country ?? "IT",
      zip: initialClient.zip ?? "",
      province: initialClient.province ?? "",
      city: initialClient.city ?? "",
      address: initialClient.address ?? "",
      companyName: initialClient.companyName ?? "",
      taxCode: initialClient.taxCode ?? "",
      vatNumber: initialClient.vatNumber ?? "",
      email: initialClient.email ?? "",
      phone: initialClient.phone ?? "",
      sdiCode: initialClient.sdiCode ?? "",
      legalForm: initialClient.legalForm ?? "",
      reaNumber: initialClient.reaNumber ?? "",
      chamberCode: initialClient.chamberCode ?? "",
      pecEmail: initialClient.pecEmail ?? "",
      legalAddress: initialClient.legalAddress ?? "",
      legalCivicNumber: initialClient.legalCivicNumber ?? "",
      legalPostalCode: initialClient.legalPostalCode ?? "",
      legalCity: initialClient.legalCity ?? "",
      legalProvince: initialClient.legalProvince ?? "",
      legalCountry: initialClient.legalCountry ?? "IT",
    });
  }, [initialClient, form]);

  const onSubmit: SubmitHandler<ClientFormValues> = async (values) => {
    setSaving(true);
    try {


      const basePayload = {
        ...values,
        id: initialClient?.id ?? values.id,
      };

      const payload: ClientPayload =
        values.type === "LEGAL"
          ? { ...basePayload, type: "LEGAL" }
          : { ...basePayload, type: "PHYSICAL" };


      const saved = await createOrUpdateClient(payload);

      toast.success(t("clients.success.saved"), {
        description: t("clients.success.clientSaved"),
      });

      const targetId = (saved as any)?.id ?? initialClient?.id;
      router.push(targetId ? `/clients/${targetId}` : "/clients");
    } catch (err) {
      console.error(t("clients.error.savingClient"), err);
      toast.error(t("clients.error.error"), {
        description: t("clients.error.savingClient"),
      });
      setSaving(false);
    }
  };

  const displayName =
    personType === "LEGAL"
      ? watchedValues.companyName || "Nuova azienda"
      : [watchedValues.lastName, watchedValues.firstName].filter(Boolean).join(" ") ||
      "Nuovo cliente";

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="/clients">Clienti</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>
                    {isEdit ? t("clients.form.editClient") : t("clients.form.newClient")}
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
                {isEdit ? t("clients.form.editClient") : t("clients.form.newClient")}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Compila i dati anagrafici, fiscali e di contatto per registrare il cliente.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/clients")}
              disabled={saving}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Torna ai clienti
            </Button>
          </div>

          <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* Colonna principale */}
              <div className="space-y-6 lg:col-span-2">
                {/* Tipo soggetto */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Tipo di soggetto</CardTitle>
                    <CardDescription>
                      Seleziona se il cliente è una persona fisica o una persona giuridica.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Controller
                      name="type"
                      control={form.control}
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger className="w-full sm:w-64">
                            <SelectValue placeholder="Seleziona tipo persona" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              <SelectLabel>Tipo persona</SelectLabel>
                              <SelectItem value="PHYSICAL">Persona fisica</SelectItem>
                              <SelectItem value="LEGAL">Persona giuridica</SelectItem>
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </CardContent>
                </Card>

                {/* PERSONA FISICA */}
                {personType === "PHYSICAL" && (
                  <>
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Anagrafica</CardTitle>
                        <CardDescription>
                          Inserendo un codice fiscale valido di 16 caratteri, data, sesso e luogo di nascita vengono compilati in automatico.
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <Controller
                            name="firstName"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="firstName">{t("clients.form.firstName")} *</Label>
                                <Input
                                  id="firstName"
                                  {...field}
                                  value={field.value ?? ""}
                                  className={fieldState.error ? "border-destructive" : ""}
                                />
                                {fieldState.error && (
                                  <p className="text-sm text-destructive">{fieldState.error.message}</p>
                                )}
                              </div>
                            )}
                          />

                          <Controller
                            name="lastName"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="lastName">{t("clients.form.lastName")} *</Label>
                                <Input
                                  id="lastName"
                                  {...field}
                                  value={field.value ?? ""}
                                  className={fieldState.error ? "border-destructive" : ""}
                                />
                                {fieldState.error && (
                                  <p className="text-sm text-destructive">{fieldState.error.message}</p>
                                )}
                              </div>
                            )}
                          />
                        </div>

                        <Controller
                          name="taxCode"
                          control={form.control}
                          render={({ field, fieldState }) => (
                            <div className="space-y-2">
                              <Label htmlFor="taxCode">{t("clients.form.taxCode")} *</Label>
                              <Input
                                id="taxCode"
                                {...field}
                                value={field.value ?? ""}
                                className={`uppercase ${fieldState.error ? "border-destructive" : ""}`}
                              />
                              {fieldState.error && (
                                <p className="text-sm text-destructive">{fieldState.error.message}</p>
                              )}
                            </div>
                          )}
                        />

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <Controller
                            name="gender"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="gender">{t("clients.form.gender")} *</Label>
                                <Input
                                  id="gender"
                                  {...field}
                                  value={field.value ?? ""}
                                  className={fieldState.error ? "border-destructive" : ""}
                                />
                                {fieldState.error && (
                                  <p className="text-sm text-destructive">{fieldState.error.message}</p>
                                )}
                              </div>
                            )}
                          />

                          <Controller
                            name="birthDate"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="birthDate">{t("clients.form.birthDate")} *</Label>
                                <Popover>
                                  <PopoverTrigger asChild>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      className={`w-full justify-start ${fieldState.error ? "border-destructive" : ""
                                        }`}
                                    >
                                      {field.value
                                        ? format(new Date(field.value), "yyyy-MM-dd")
                                        : "Seleziona data"}
                                      <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                    </Button>
                                  </PopoverTrigger>
                                  <PopoverContent className="w-auto p-0">
                                    <DatePicker
                                      mode="single"
                                      selected={field.value ? new Date(field.value) : undefined}
                                      onSelect={(date) =>
                                        field.onChange(date ? date.toISOString() : "")
                                      }
                                    />
                                  </PopoverContent>
                                </Popover>
                                {fieldState.error && (
                                  <p className="text-sm text-destructive">{fieldState.error.message}</p>
                                )}
                              </div>
                            )}
                          />
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                          <div className="sm:col-span-2">
                            <Controller
                              name="birthPlace"
                              control={form.control}
                              render={({ field, fieldState }) => (
                                <div className="space-y-2">
                                  <Label htmlFor="birthPlace">{t("clients.form.birthPlace")} *</Label>
                                  <Input
                                    id="birthPlace"
                                    {...field}
                                    value={field.value ?? ""}
                                    className={fieldState.error ? "border-destructive" : ""}
                                  />
                                  {fieldState.error && (
                                    <p className="text-sm text-destructive">{fieldState.error.message}</p>
                                  )}
                                </div>
                              )}
                            />
                          </div>

                          <Controller
                            name="birthProvince"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="birthProvince">
                                  {t("clients.form.birthProvince")} *
                                </Label>
                                <Input
                                  id="birthProvince"
                                  {...field}
                                  value={field.value ?? ""}
                                  className={fieldState.error ? "border-destructive" : ""}
                                />
                                {fieldState.error && (
                                  <p className="text-sm text-destructive">{fieldState.error.message}</p>
                                )}
                              </div>
                            )}
                          />

                          <Controller
                            name="country"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="birthCountry">{t("clients.form.country")} *</Label>
                                <Input
                                  id="birthCountry"
                                  {...field}
                                  value={field.value ?? ""}
                                  className={fieldState.error ? "border-destructive" : ""}
                                />
                                {fieldState.error && (
                                  <p className="text-sm text-destructive">{fieldState.error.message}</p>
                                )}
                              </div>
                            )}
                          />
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Residenza</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <Controller
                          name="country"
                          control={form.control}
                          render={({ field, fieldState }) => (
                            <div className="space-y-2">
                              <Label>{t("clients.form.country")}</Label>
                              <CountrySelector
                                value={field.value}
                                onChange={(value) => {
                                  form.setValue("country", value);
                                  setCountry(value);
                                  if (value !== "IT") {
                                    form.setValue("city", "");
                                    form.setValue("province", "");
                                    form.setValue("zip", "");
                                  }
                                }}
                              />
                              {fieldState.error && (
                                <p className="text-sm text-destructive">{fieldState.error.message}</p>
                              )}
                            </div>
                          )}
                        />

                        {country === "IT" ? (
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                            <div className="sm:col-span-4">
                              <Controller
                                name="city"
                                control={form.control}
                                render={({ fieldState }) => (
                                  <div className="space-y-2">
                                    <Label htmlFor="city">{t("clients.form.city")} *</Label>
                                    <CitySearch
                                      value={form.getValues("city")}
                                      onChange={(postalCode) => {
                                        form.setValue("zip", postalCode.postalCode);
                                        form.setValue("province", postalCode.provinceName || "");
                                        form.setValue("city", postalCode.placeName || "");
                                        form.setValue("country", "IT");
                                      }}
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
                              name="zip"
                              control={form.control}
                              render={({ field, fieldState }) => (
                                <div className="space-y-2">
                                  <Label htmlFor="zip">{t("clients.form.zip")} *</Label>
                                  <Input
                                    id="zip"
                                    {...field}
                                    value={field.value ?? ""}
                                    className={fieldState.error ? "border-destructive" : ""}
                                  />
                                  {fieldState.error && (
                                    <p className="text-sm text-destructive">
                                      {fieldState.error.message}
                                    </p>
                                  )}
                                </div>
                              )}
                            />

                            <div className="sm:col-span-3">
                              <Controller
                                name="province"
                                control={form.control}
                                render={({ field, fieldState }) => (
                                  <div className="space-y-2">
                                    <Label htmlFor="province">{t("clients.form.province")} *</Label>
                                    <Input
                                      id="province"
                                      {...field}
                                      value={field.value ?? ""}
                                      className={fieldState.error ? "border-destructive" : ""}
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

                            <div className="sm:col-span-2">
                              <Controller
                                name="sdiCode"
                                control={form.control}
                                render={({ field, fieldState }) => (
                                  <div className="space-y-2">
                                    <Label htmlFor="sdiCode">{t("clients.form.sdiCode")}</Label>
                                    <Input
                                      id="sdiCode"
                                      {...field}
                                      value={field.value ?? ""}
                                      className={fieldState.error ? "border-destructive" : ""}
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
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                            <Controller
                              name="zip"
                              control={form.control}
                              render={({ field, fieldState }) => (
                                <div className="space-y-2">
                                  <Label htmlFor="zip">{t("clients.form.zip")} *</Label>
                                  <Input
                                    id="zip"
                                    {...field}
                                    value={field.value ?? ""}
                                    className={fieldState.error ? "border-destructive" : ""}
                                  />
                                  {fieldState.error && (
                                    <p className="text-sm text-destructive">
                                      {fieldState.error.message}
                                    </p>
                                  )}
                                </div>
                              )}
                            />

                            <div className="sm:col-span-3">
                              <Controller
                                name="city"
                                control={form.control}
                                render={({ field, fieldState }) => (
                                  <div className="space-y-2">
                                    <Label htmlFor="city">{t("clients.form.city")} *</Label>
                                    <Input
                                      id="city"
                                      {...field}
                                      value={field.value ?? ""}
                                      className={fieldState.error ? "border-destructive" : ""}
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
                          </div>
                        )}

                        <Controller
                          name="address"
                          control={form.control}
                          render={({ field, fieldState }) => (
                            <div className="space-y-2">
                              <Label htmlFor="address">{t("clients.form.address")} *</Label>
                              <Input
                                id="address"
                                {...field}
                                value={field.value ?? ""}
                                className={fieldState.error ? "border-destructive" : ""}
                              />
                              {fieldState.error && (
                                <p className="text-sm text-destructive">{fieldState.error.message}</p>
                              )}
                            </div>
                          )}
                        />
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Contatti</CardTitle>
                      </CardHeader>
                      <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Controller
                          name="email"
                          control={form.control}
                          render={({ field, fieldState }) => (
                            <div className="space-y-2">
                              <Label htmlFor="email">{t("clients.form.email")} *</Label>
                              <Input
                                id="email"
                                {...field}
                                value={field.value ?? ""}
                                className={fieldState.error ? "border-destructive" : ""}
                              />
                              {fieldState.error && (
                                <p className="text-sm text-destructive">{fieldState.error.message}</p>
                              )}
                            </div>
                          )}
                        />

                        <Controller
                          name="phone"
                          control={form.control}
                          render={({ field, fieldState }) => (
                            <div className="space-y-2">
                              <Label htmlFor="phone">{t("clients.form.phone")}</Label>
                              <Input
                                id="phone"
                                {...field}
                                value={field.value ?? ""}
                                className={fieldState.error ? "border-destructive" : ""}
                              />
                              {fieldState.error && (
                                <p className="text-sm text-destructive">{fieldState.error.message}</p>
                              )}
                            </div>
                          )}
                        />
                      </CardContent>
                    </Card>
                  </>
                )}

                {/* PERSONA GIURIDICA */}
                {personType === "LEGAL" && (
                  <>
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Anagrafica aziendale</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <Controller
                          name="companyName"
                          control={form.control}
                          render={({ field, fieldState }) => (
                            <div className="space-y-2">
                              <Label htmlFor="companyName">
                                {t("clients.form.companyName")} *
                              </Label>
                              <Input
                                id="companyName"
                                {...field}
                                value={field.value ?? ""}
                                className={fieldState.error ? "border-destructive" : ""}
                              />
                              {fieldState.error && (
                                <p className="text-sm text-destructive">{fieldState.error.message}</p>
                              )}
                            </div>
                          )}
                        />

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <Controller
                            name="vatNumber"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="vatNumber">
                                  {t("clients.form.vatNumber")} *
                                </Label>
                                <Input
                                  id="vatNumber"
                                  {...field}
                                  value={field.value ?? ""}
                                  className={fieldState.error ? "border-destructive" : ""}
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
                            name="legalForm"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label>Forma giuridica *</Label>
                                <Select value={field.value} onValueChange={field.onChange}>
                                  <SelectTrigger
                                    className={fieldState.error ? "border-destructive" : ""}
                                  >
                                    <SelectValue placeholder="Seleziona forma giuridica" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectGroup>
                                      <SelectLabel>Forma giuridica</SelectLabel>
                                      {LEGAL_FORMS.map((lf) => (
                                        <SelectItem key={lf.value} value={lf.value}>
                                          {lf.label}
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
                            )}
                          />
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                          <Controller
                            name="reaNumber"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="reaNumber">{t("clients.form.reaNumber")}</Label>
                                <Input
                                  id="reaNumber"
                                  {...field}
                                  value={field.value ?? ""}
                                  className={fieldState.error ? "border-destructive" : ""}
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
                            name="chamberCode"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="chamberCode">
                                  {t("clients.form.chamberCode")}
                                </Label>
                                <Input
                                  id="chamberCode"
                                  {...field}
                                  value={field.value ?? ""}
                                  className={fieldState.error ? "border-destructive" : ""}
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
                            name="sdiCode"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="sdiCode">{t("clients.form.sdiCode")}</Label>
                                <Input
                                  id="sdiCode"
                                  {...field}
                                  value={field.value ?? ""}
                                  className={fieldState.error ? "border-destructive" : ""}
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
                            name="pecEmail"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="pecEmail">{t("clients.form.pecEmail")}</Label>
                                <Input
                                  id="pecEmail"
                                  {...field}
                                  value={field.value ?? ""}
                                  className={fieldState.error ? "border-destructive" : ""}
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
                            name="email"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="legalEmail">{t("clients.form.email")}</Label>
                                <Input
                                  id="legalEmail"
                                  {...field}
                                  value={field.value ?? ""}
                                  className={fieldState.error ? "border-destructive" : ""}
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

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Sede legale</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                          <div className="sm:col-span-3">
                            <Controller
                              name="legalAddress"
                              control={form.control}
                              render={({ field, fieldState }) => (
                                <div className="space-y-2">
                                  <Label htmlFor="legalAddress">
                                    {t("clients.form.legalAddress")} *
                                  </Label>
                                  <Input
                                    id="legalAddress"
                                    {...field}
                                    value={field.value ?? ""}
                                    className={fieldState.error ? "border-destructive" : ""}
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
                            name="legalCivicNumber"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="legalCivicNumber">
                                  {t("clients.form.legalCivicNumber")}
                                </Label>
                                <Input
                                  id="legalCivicNumber"
                                  {...field}
                                  value={field.value ?? ""}
                                  className={fieldState.error ? "border-destructive" : ""}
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

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                          <Controller
                            name="legalPostalCode"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="legalPostalCode">
                                  {t("clients.form.legalPostalCode")}
                                </Label>
                                <Input
                                  id="legalPostalCode"
                                  {...field}
                                  value={field.value ?? ""}
                                  className={fieldState.error ? "border-destructive" : ""}
                                />
                                {fieldState.error && (
                                  <p className="text-sm text-destructive">
                                    {fieldState.error.message}
                                  </p>
                                )}
                              </div>
                            )}
                          />

                          <div className="sm:col-span-2">
                            <Controller
                              name="legalCity"
                              control={form.control}
                              render={({ field, fieldState }) => (
                                <div className="space-y-2">
                                  <Label htmlFor="legalCity">
                                    {t("clients.form.legalCity")}
                                  </Label>
                                  <Input
                                    id="legalCity"
                                    {...field}
                                    value={field.value ?? ""}
                                    className={fieldState.error ? "border-destructive" : ""}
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
                            name="legalProvince"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="legalProvince">
                                  {t("clients.form.legalProvince")}
                                </Label>
                                <Input
                                  id="legalProvince"
                                  {...field}
                                  value={field.value ?? ""}
                                  className={fieldState.error ? "border-destructive" : ""}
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
                          name="legalCountry"
                          control={form.control}
                          render={({ field, fieldState }) => (
                            <div className="space-y-2">
                              <Label htmlFor="legalCountry">
                                {t("clients.form.legalCountry")}
                              </Label>
                              <Input
                                id="legalCountry"
                                {...field}
                                value={field.value ?? ""}
                                className={fieldState.error ? "border-destructive" : ""}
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

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Legale rappresentante</CardTitle>
                      </CardHeader>
                      <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Controller
                          name="firstName"
                          control={form.control}
                          render={({ field, fieldState }) => (
                            <div className="space-y-2">
                              <Label htmlFor="repFirstName">{t("clients.form.firstName")} *</Label>
                              <Input
                                id="repFirstName"
                                {...field}
                                value={field.value ?? ""}
                                className={fieldState.error ? "border-destructive" : ""}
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
                          name="lastName"
                          control={form.control}
                          render={({ field, fieldState }) => (
                            <div className="space-y-2">
                              <Label htmlFor="repLastName">{t("clients.form.lastName")} *</Label>
                              <Input
                                id="repLastName"
                                {...field}
                                value={field.value ?? ""}
                                className={fieldState.error ? "border-destructive" : ""}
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
                  </>
                )}
              </div>

              {/* Colonna laterale: riepilogo e azioni */}
              <div className="space-y-6 lg:sticky lg:top-6 lg:h-fit">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      {personType === "LEGAL" ? (
                        <Building2 className="h-4 w-4 text-primary" />
                      ) : (
                        <User className="h-4 w-4 text-primary" />
                      )}
                      Riepilogo cliente
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <dl className="space-y-2.5 text-sm">
                      <div className="flex justify-between gap-3">
                        <dt className="text-muted-foreground">Tipo</dt>
                        <dd className="font-medium">
                          {personType === "LEGAL" ? "Persona giuridica" : "Persona fisica"}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-muted-foreground">Denominazione</dt>
                        <dd className="truncate font-medium">{displayName}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-muted-foreground">
                          {personType === "LEGAL" ? "P. IVA" : "Codice fiscale"}
                        </dt>
                        <dd className="font-medium uppercase">
                          {personType === "LEGAL"
                            ? watchedValues.vatNumber || "—"
                            : watchedValues.taxCode || "—"}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-muted-foreground">Email</dt>
                        <dd className="truncate font-medium">{watchedValues.email || "—"}</dd>
                      </div>
                    </dl>

                    <Separator />

                    <div className="flex flex-col gap-2">
                      <Button type="submit" disabled={saving}>
                        {saving ? "Salvataggio..." : "Salva cliente"}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        disabled={saving}
                        onClick={() => router.push("/clients")}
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
