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
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as DatePicker } from "@/components/ui/calendar";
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
import { LEGAL_FORMS } from "@/data/legal-forms";
import { SubjectFormSchema } from "@/validators/subjectSchema";
import { createOrUpdateSubject } from "@/api/subjects";
import { useAuth } from "@/context/AuthProvider";

type SubjectFormValues = z.infer<typeof SubjectFormSchema>;

interface NewSubjectPageProps {
  /** Opzionale: se passi un soggetto esistente in modalità modifica */
  initialSubject?: Partial<SubjectFormValues> | null;
}

export default function NewSubjectPage({ initialSubject = null }: NewSubjectPageProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const { user } = useAuth();

  const [saving, setSaving] = useState(false);

  const isEdit = Boolean((initialSubject as any)?.id);

  const form = useForm<SubjectFormValues>({
    resolver: zodResolver(SubjectFormSchema) as any,
    defaultValues: {
      type: initialSubject?.type ?? "PHYSICAL",
      ...initialSubject,
    } as any,
    mode: "onBlur",
  });

  const personType = form.watch("type");
  const taxCodeValue = form.watch("taxCode");
  const watchedValues = form.watch() as any;

  // Sincronizza initialSubject se cambia
  useEffect(() => {
    if (!initialSubject) return;
    form.reset({
      type: initialSubject.type ?? "PHYSICAL",
      ...initialSubject,
    } as any);
  }, [initialSubject, form]);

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

  const onSubmit: SubmitHandler<SubjectFormValues> = async (values) => {
    setSaving(true);
    try {
      if (!user?.client) {
        toast.error(t("clients.error.error"), {
          description: t("clients.error.authError"),
        });
        setSaving(false);
        return;
      }

      const res = await createOrUpdateSubject({
        ...values,
        id: (initialSubject as any)?.id,
        clientId: user.client.id,
      });

      toast.success("Soggetto salvato con successo", {
        description: "I dati del soggetto sono stati salvati correttamente.",
      });

      const targetId = res?.subject?.id ?? (initialSubject as any)?.id;
      router.push(targetId ? `/subjects/${targetId}` : "/subjects");
    } catch (error) {
      console.error("Error saving subject:", error);
      toast.error(t("clients.error.error"), {
        description: t("clients.error.clientError"),
      });
      setSaving(false);
    }
  };

  const displayName =
    personType === "LEGAL"
      ? watchedValues.companyName || "Nuova azienda"
      : [watchedValues.lastName, watchedValues.firstName].filter(Boolean).join(" ") ||
        "Nuovo soggetto";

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
                  <BreadcrumbLink href="/subjects">Soggetti</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>
                    {isEdit ? "Modifica soggetto" : "Nuovo soggetto"}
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
                {isEdit ? "Modifica soggetto" : "Nuovo soggetto"}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Compila i dati anagrafici, fiscali, bancari e di contatto del soggetto.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/subjects")}
              disabled={saving}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Torna ai soggetti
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
                      Seleziona se il soggetto è una persona fisica o una persona giuridica.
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

                {/* === PERSONA FISICA === */}
                {personType === "PHYSICAL" && (
                  <>
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Dati anagrafici</CardTitle>
                        <CardDescription>
                          Inserendo un codice fiscale valido di 16 caratteri, data, sesso e luogo di nascita vengono compilati automaticamente.
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <Controller
                            name="firstName"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="firstName">Nome *</Label>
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
                                <Label htmlFor="lastName">Cognome *</Label>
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
                              <Label htmlFor="taxCode">Codice fiscale *</Label>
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
                                <Label htmlFor="birthDate">Data di nascita *</Label>
                                <Popover>
                                  <PopoverTrigger asChild>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      className={`w-full justify-start ${
                                        fieldState.error ? "border-destructive" : ""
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

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                          <div className="sm:col-span-2">
                            <Controller
                              name="birthPlace"
                              control={form.control}
                              render={({ field, fieldState }) => (
                                <div className="space-y-2">
                                  <Label htmlFor="birthPlace">Luogo di nascita *</Label>
                                  <Input
                                    id="birthPlace"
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
                            name="birthProvince"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="birthProvince">Provincia di nascita *</Label>
                                <Input
                                  id="birthProvince"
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
                        <CardTitle className="text-base">Residenza</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <Controller
                          name="address"
                          control={form.control}
                          render={({ field, fieldState }) => (
                            <div className="space-y-2">
                              <Label htmlFor="address">Indirizzo</Label>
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

                        <Controller
                          name="city"
                          control={form.control}
                          render={({ fieldState }) => (
                            <div className="space-y-2">
                              <Label htmlFor="city">{t("clients.form.city")} *</Label>
                              <CitySearch
                                value={form.getValues("city") ?? ""}
                                onChange={(postalCode) => {
                                  form.setValue("postalCode", postalCode.postalCode);
                                  form.setValue("province", postalCode.provinceCode || "");
                                  form.setValue("city", postalCode.placeName || "");
                                  form.setValue("country", "IT");
                                }}
                              />
                              {fieldState.error && (
                                <p className="text-sm text-destructive">{fieldState.error.message}</p>
                              )}
                            </div>
                          )}
                        />

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                          <Controller
                            name="postalCode"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="postalCode">CAP</Label>
                                <Input
                                  id="postalCode"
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
                            name="province"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="province">Provincia</Label>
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

                          <Controller
                            name="country"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="country">Paese</Label>
                                <Input
                                  id="country"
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
                        <CardTitle className="text-base">Contatti</CardTitle>
                      </CardHeader>
                      <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Controller
                          name="phone"
                          control={form.control}
                          render={({ field, fieldState }) => (
                            <div className="space-y-2">
                              <Label htmlFor="phone">Telefono</Label>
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

                        <Controller
                          name="email"
                          control={form.control}
                          render={({ field, fieldState }) => (
                            <div className="space-y-2">
                              <Label htmlFor="email">Email</Label>
                              <Input
                                id="email"
                                type="email"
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

                        <div className="sm:col-span-2">
                          <Controller
                            name="pecEmail"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="pecEmail">PEC</Label>
                                <Input
                                  id="pecEmail"
                                  type="email"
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
                        <CardTitle className="text-base">Dati bancari</CardTitle>
                      </CardHeader>
                      <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Controller
                          name="iban"
                          control={form.control}
                          render={({ field, fieldState }) => (
                            <div className="space-y-2">
                              <Label htmlFor="iban">IBAN</Label>
                              <Input
                                id="iban"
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

                        <Controller
                          name="swift"
                          control={form.control}
                          render={({ field, fieldState }) => (
                            <div className="space-y-2">
                              <Label htmlFor="swift">Swift code</Label>
                              <Input
                                id="swift"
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
                      </CardContent>
                    </Card>
                  </>
                )}

                {/* === PERSONA GIURIDICA === */}
                {personType === "LEGAL" && (
                  <>
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Dati aziendali</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <Controller
                          name="companyName"
                          control={form.control}
                          render={({ field, fieldState }) => (
                            <div className="space-y-2">
                              <Label htmlFor="companyName">Ragione sociale *</Label>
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
                                <Label htmlFor="vatNumber">Partita IVA *</Label>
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

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <Controller
                            name="reaNumber"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="reaNumber">REA</Label>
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
                            name="sdiCode"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="sdiCode">Codice SDI</Label>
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

                        <Controller
                          name="pecEmail"
                          control={form.control}
                          render={({ field, fieldState }) => (
                            <div className="space-y-2">
                              <Label htmlFor="legalPecEmail">PEC</Label>
                              <Input
                                id="legalPecEmail"
                                type="email"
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
                        <CardTitle className="text-base">Sede legale</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <Controller
                          name="legalAddress"
                          control={form.control}
                          render={({ field, fieldState }) => (
                            <div className="space-y-2">
                              <Label htmlFor="legalAddress">Indirizzo *</Label>
                              <Input
                                id="legalAddress"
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
                          name="legalCity"
                          control={form.control}
                          render={({ fieldState }) => (
                            <div className="space-y-2">
                              <Label htmlFor="legalCity">{t("clients.form.city")} *</Label>
                              <CitySearch
                                value={form.getValues("legalCity") ?? ""}
                                onChange={(postalCode) => {
                                  form.setValue("legalPostalCode", postalCode.postalCode);
                                  form.setValue("legalProvince", postalCode.provinceName || "");
                                  form.setValue("legalCity", postalCode.placeName || "");
                                  form.setValue("legalCountry", "IT");
                                }}
                              />
                              {fieldState.error && (
                                <p className="text-sm text-destructive">{fieldState.error.message}</p>
                              )}
                            </div>
                          )}
                        />

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                          <Controller
                            name="legalPostalCode"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="legalPostalCode">CAP *</Label>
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

                          <Controller
                            name="legalProvince"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="legalProvince">Provincia *</Label>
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

                          <Controller
                            name="legalCountry"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="legalCountry">Paese *</Label>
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
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Legale rappresentante</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <Controller
                            name="firstName"
                            control={form.control}
                            render={({ field, fieldState }) => (
                              <div className="space-y-2">
                                <Label htmlFor="repFirstName">Nome *</Label>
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
                                <Label htmlFor="repLastName">Cognome *</Label>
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
                        </div>

                        <Controller
                          name="taxCode"
                          control={form.control}
                          render={({ field, fieldState }) => (
                            <div className="space-y-2">
                              <Label htmlFor="repTaxCode">Codice fiscale *</Label>
                              <Input
                                id="repTaxCode"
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
                              <Label htmlFor="legalEmail">Email</Label>
                              <Input
                                id="legalEmail"
                                type="email"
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
                              <Label htmlFor="legalPhone">Telefono</Label>
                              <Input
                                id="legalPhone"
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
                      Riepilogo soggetto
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
                        {saving ? "Salvataggio..." : "Salva soggetto"}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        disabled={saving}
                        onClick={() => router.push("/subjects")}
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
