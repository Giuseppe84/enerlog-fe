import type { Metadata } from "next";
import Link from "next/link";
import { Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";

const APP_NAME = "Energol"; // ipotesi: cambia con il nome che preferisci
const LOGIN_HREF = "/login";

// Portale interno: niente indicizzazione né anteprime nei motori di ricerca
export const metadata: Metadata = {
  title: `${APP_NAME} | Accesso`,
  description: "Gestionale interno.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
};

export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
          <span className="mb-2 flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Zap className="size-6" aria-hidden="true" />
          </span>
          <h1 className="text-2xl">{APP_NAME}</h1>
          <CardDescription>Gestionale interno per pratiche, ordini, fatture e bilancio.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button asChild className="w-full">
            <Link href={LOGIN_HREF}>Accedi</Link>
          </Button>
          <p className="text-center text-xs text-muted-foreground">Accesso riservato.</p>
        </CardContent>
      </Card>
    </main>
  );
}