"use client";

import { useEffect, type ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import { LEGAL_FORMS } from "@/data/legal-forms";
import { zodResolver } from "@hookform/resolvers/zod";
import { SubjectFormSchema } from "@/validators/subjectSchema";
import { Separator } from "@/components/ui/separator";
import { createOrUpdateSubject } from "@/api/subjects";
import { toast } from "sonner";
import { useForm, Controller, type SubmitHandler, type Control } from "react-hook-form";
import { z } from "zod";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar as CalendarIcon, Building2, User } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { Calendar as DatePicker } from "@/components/ui/calendar";
import CodiceFiscale from "codice-fiscale-js";

import { useAuth } from "@/context/AuthProvider";
import CitySearch from "@/components/fields/city-search";

type SubjectFormValues = z.infer<typeof SubjectFormSchema>;

interface SubjectFormModalProps {
  subject: SubjectFormValues | null;
  setSubject: React.Dispatch<React.SetStateAction<SubjectFormValues | null>>;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

function SectionTitle({ title, description }: { title: string; description?: string }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-3">
        <h3 className="shrink-0 text-sm font-semibold tracking-tight text-foreground">
          {title}
        </h3>
        <Separator className="flex-1" />
      </div>
      {description && (
        <p className="text-xs text-muted-foreground">{description}</p>
      )}
    </div>
  );
}

function TextField({
  control,
  name,
  label,
  type = "text",
  placeholder,
  className,
  inputClassName,
}: {
  control: Control<SubjectFormValues>;
  name: keyof SubjectFormValues & string;
  label: string;
  type?: string;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
}) {
  return (
    <Controller
      name={name as any}
      control={control}
      render={({ field, fieldState }) => (
        <div className={`space-y-1.5 ${className ?? ""}`}>
          <Label htmlFor={name}>{label}</Label>
          <Input
            id={name}
            type={type}
            placeholder={placeholder}
            {...field}
            value={field.value ?? ""}
            className={`${fieldState.error ? "border-destructive" : ""} ${inputClassName ?? ""}`}
          />
          {fieldState.error && (
            <p className="text-xs text-destructive">{fieldState.error.message}</p>
          )}
        </div>
      )}
    />
  );
}

export function SubjectModal({
  subject,
  isOpen,
  setIsOpen,
  setSubject,
}: SubjectFormModalProps) {
  const { t } = useTranslation();
  const { user } = useAuth();

  const form = useForm<SubjectFormValues>({
    resolver: zodResolver(SubjectFormSchema),
    defaultValues: {
      type: subject?.type ?? "PHYSICAL",
      ...subject,
    },
    mode: "onBlur",
  });

  const type = form.watch("type");
  const taxCodeValue = form.watch("taxCode");

  const handleSuccess = () => {
    toast.success("Soggetto salvato con successo", {
      description: "I dati del soggetto sono stati salvati correttamente.",
    });
    setIsOpen(false);
  };

  const handleError = (message?: string) => {
    toast.error(t("clients.error.error"), {
      description: message || t("clients.error.clientError"),
    });
  };

  useEffect(() => {
    if (isOpen) {
      form.reset({
        type: subject?.type ?? "PHYSICAL",
        ...subject,
      });
    }
  }, [isOpen, subject, form]);

  useEffect(() => {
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
      // Codice fiscale non valido o incompleto: ignora l'autocompilazione
    }
  }, [taxCodeValue, form]);

  const onSubmit: SubmitHandler<SubjectFormValues> = async (values) => {
    try {
      if (!user?.client) {
        handleError(t("clients.error.authError"));
        return;
      }

      const res = await createOrUpdateSubject({
        ...values,
        id: subject?.id,
        clientId: user.client.id,
      });
      setSubject(res.subject);
      handleSuccess();
    } catch (error) {
      console.error("Error saving subject:", error);
      handleError();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="flex max-h-[90vh] w-[95vw] max-w-none flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl">
        <DialogHeader className="shrink-0 border-b px-6 py-4">
          <DialogTitle>
            {subject ? "Modifica soggetto" : "Nuovo soggetto"}
          </DialogTitle>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex min-h-0 flex-1 flex-col"
          noValidate
        >
          <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
            {/* Tipo soggetto */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/30 p-3">
              <div className="space-y-0.5">
                <p className="text-sm font-medium">Tipologia soggetto</p>
                <p className="text-xs text-muted-foreground">
                  Seleziona se si tratta di persona fisica o azienda.
                </p>
              </div>

              <Controller
                name="type"
                control={form.control}
                render={({ field }) => (
                  <div className="inline-flex rounded-md border bg-background p-0.5">
                    <button
                      type="button"
                      onClick={() => field.onChange("PHYSICAL")}
                      className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                        field.value === "PHYSICAL"
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <User className="h-4 w-4" />
                      Persona fisica
                    </button>
                    <button
                      type="button"
                      onClick={() => field.onChange("LEGAL")}
                      className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                        field.value === "LEGAL"
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Building2 className="h-4 w-4" />
                      Persona giuridica
                    </button>
                  </div>
                )}
              />
            </div>

            {/* === PHYSICAL === */}
            {type === "PHYSICAL" && (
              <div className="space-y-6">
                <section className="space-y-4">
                  <SectionTitle
                    title="Dati anagrafici"
                    description="Inserendo un codice fiscale valido, nascita e sesso vengono compilati automaticamente."
                  />
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <TextField control={form.control} name="firstName" label="Nome *" />
                    <TextField control={form.control} name="lastName" label="Cognome *" />
                    <TextField
                      control={form.control}
                      name="taxCode"
                      label="Codice fiscale *"
                      inputClassName="uppercase"
                    />
                    <TextField
                      control={form.control}
                      name="gender"
                      label={`${t("clients.form.gender")} *`}
                      inputClassName="uppercase"
                    />

                    <Controller
                      name="birthDate"
                      control={form.control}
                      render={({ field, fieldState }) => (
                        <div className="space-y-1.5">
                          <Label>Data di nascita *</Label>
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button
                                type="button"
                                variant="outline"
                                className={`w-full justify-start font-normal ${
                                  fieldState.error ? "border-destructive" : ""
                                }`}
                              >
                                <CalendarIcon className="mr-2 h-4 w-4 opacity-50" />
                                {field.value
                                  ? format(new Date(field.value), "dd/MM/yyyy")
                                  : "Seleziona data"}
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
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
                            <p className="text-xs text-destructive">
                              {fieldState.error.message}
                            </p>
                          )}
                        </div>
                      )}
                    />

                    <TextField control={form.control} name="birthPlace" label="Luogo di nascita *" />
                    <TextField
                      control={form.control}
                      name="birthProvince"
                      label="Provincia di nascita *"
                      inputClassName="uppercase"
                    />
                  </div>
                </section>

                <section className="space-y-4">
                  <SectionTitle title="Residenza" />
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
                    <TextField
                      control={form.control}
                      name="address"
                      label="Indirizzo"
                      className="lg:col-span-3"
                    />
                    <Controller
                      name="city"
                      control={form.control}
                      render={({ field, fieldState }) => (
                        <div className="space-y-1.5 lg:col-span-3">
                          <Label htmlFor="city">{t("clients.form.city")} *</Label>
                          <CitySearch
                            onChange={(postalCode) => {
                              form.setValue("postalCode", postalCode.postalCode);
                              form.setValue("province", postalCode.provinceCode || "");
                              form.setValue("city", postalCode.placeName || "");
                              form.setValue("country", "IT");
                            }}
                            value={field.value ?? ""}
                          />
                          {fieldState.error && (
                            <p className="text-xs text-destructive">
                              {fieldState.error.message}
                            </p>
                          )}
                        </div>
                      )}
                    />
                    <TextField
                      control={form.control}
                      name="postalCode"
                      label="CAP"
                      className="lg:col-span-2"
                    />
                    <TextField
                      control={form.control}
                      name="province"
                      label="Provincia"
                      className="lg:col-span-2"
                      inputClassName="uppercase"
                    />
                    <TextField
                      control={form.control}
                      name="country"
                      label="Paese"
                      className="lg:col-span-2"
                      inputClassName="uppercase"
                    />
                  </div>
                </section>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <section className="space-y-4">
                    <SectionTitle title="Contatti" />
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <TextField control={form.control} name="phone" label="Telefono" />
                      <TextField
                        control={form.control}
                        name="email"
                        label="Email"
                        type="email"
                      />
                      <TextField
                        control={form.control}
                        name="pecEmail"
                        label="PEC"
                        type="email"
                        className="sm:col-span-2"
                      />
                    </div>
                  </section>

                  <section className="space-y-4">
                    <SectionTitle title="Dati bancari" />
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <TextField
                        control={form.control}
                        name="iban"
                        label="IBAN"
                        className="sm:col-span-2"
                        inputClassName="uppercase"
                      />
                      <TextField
                        control={form.control}
                        name="swift"
                        label="Swift code"
                        className="sm:col-span-2"
                        inputClassName="uppercase"
                      />
                    </div>
                  </section>
                </div>
              </div>
            )}

            {/* === LEGAL === */}
            {type === "LEGAL" && (
              <div className="space-y-6">
                <section className="space-y-4">
                  <SectionTitle title="Dati aziendali" />
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <TextField
                      control={form.control}
                      name="companyName"
                      label="Ragione sociale *"
                      className="lg:col-span-2"
                    />
                    <TextField
                      control={form.control}
                      name="vatNumber"
                      label="Partita IVA *"
                    />

                    <Controller
                      name="legalForm"
                      control={form.control}
                      render={({ field, fieldState }) => (
                        <div className="space-y-1.5">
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
                                {LEGAL_FORMS.map((item) => (
                                  <SelectItem key={item.value} value={item.value}>
                                    {item.label}
                                  </SelectItem>
                                ))}
                              </SelectGroup>
                            </SelectContent>
                          </Select>
                          {fieldState.error && (
                            <p className="text-xs text-destructive">
                              {fieldState.error.message}
                            </p>
                          )}
                        </div>
                      )}
                    />

                    <TextField control={form.control} name="reaNumber" label="REA" />
                    <TextField
                      control={form.control}
                      name="sdiCode"
                      label="Codice SDI"
                      inputClassName="uppercase"
                    />
                    <TextField
                      control={form.control}
                      name="pecEmail"
                      label="PEC"
                      type="email"
                      className="lg:col-span-3"
                    />
                  </div>
                </section>

                <section className="space-y-4">
                  <SectionTitle title="Sede legale" />
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
                    <TextField
                      control={form.control}
                      name="legalAddress"
                      label="Indirizzo *"
                      className="lg:col-span-3"
                    />
                    <Controller
                      name="legalCity"
                      control={form.control}
                      render={({ field, fieldState }) => (
                        <div className="space-y-1.5 lg:col-span-3">
                          <Label htmlFor="legalCity">{t("clients.form.city")} *</Label>
                          <CitySearch
                            onChange={(postalCode) => {
                              form.setValue("legalPostalCode", postalCode.postalCode);
                              form.setValue("legalProvince", postalCode.provinceCode || "");
                              form.setValue("legalCity", postalCode.placeName || "");
                              form.setValue("legalCountry", "IT");
                            }}
                            value={field.value ?? ""}
                          />
                          {fieldState.error && (
                            <p className="text-xs text-destructive">
                              {fieldState.error.message}
                            </p>
                          )}
                        </div>
                      )}
                    />
                    <TextField
                      control={form.control}
                      name="legalPostalCode"
                      label="CAP *"
                      className="lg:col-span-2"
                    />
                    <TextField
                      control={form.control}
                      name="legalProvince"
                      label="Provincia *"
                      className="lg:col-span-2"
                      inputClassName="uppercase"
                    />
                    <TextField
                      control={form.control}
                      name="legalCountry"
                      label="Paese *"
                      className="lg:col-span-2"
                      inputClassName="uppercase"
                    />
                  </div>
                </section>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <section className="space-y-4">
                    <SectionTitle title="Legale rappresentante" />
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <TextField control={form.control} name="firstName" label="Nome *" />
                      <TextField control={form.control} name="lastName" label="Cognome *" />
                      <TextField
                        control={form.control}
                        name="taxCode"
                        label="Codice fiscale *"
                        className="sm:col-span-2"
                        inputClassName="uppercase"
                      />
                    </div>
                  </section>

                  <section className="space-y-4">
                    <SectionTitle title="Contatti" />
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <TextField
                        control={form.control}
                        name="email"
                        label="Email"
                        type="email"
                      />
                      <TextField control={form.control} name="phone" label="Telefono" />
                    </div>
                  </section>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="shrink-0 border-t bg-muted/20 px-6 py-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsOpen(false)}
              disabled={form.formState.isSubmitting}
            >
              Annulla
            </Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Salvataggio..." : "Salva"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}