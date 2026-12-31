"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, MoreVertical, Pencil, Trash2 } from "lucide-react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/sidebar/app-sidebar"
import { Separator } from "@/components/ui/separator"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { Order } from "@/types/order"
import { fetchOrderById } from "@/api/orders"
// TODO: adatta al nome reale della funzione di eliminazione / aggiornamento se diverso
import { deleteOrder } from "@/api/orders"

import { OrderDetail } from "./OrderDetail"
import { OrderWizardModal } from "../OrderWizardModal"

export default function Page() {
  const { t } = useTranslation()
  const router = useRouter()
  const { orderId } = useParams<{ orderId: string }>()

  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const loadOrder = async (signal?: { cancelled: boolean }) => {
    if (!orderId) return
    setLoading(true)
    try {
      const data = await fetchOrderById(orderId)
      if (!signal?.cancelled) setOrder(data)
    } catch (error) {
      console.error("Errore nel caricamento dell'ordine:", error)
      if (!signal?.cancelled) setOrder(null)
    } finally {
      if (!signal?.cancelled) setLoading(false)
    }
  }

  useEffect(() => {
    if (!orderId) return
    const state = { cancelled: false }
    loadOrder(state)
    return () => {
      state.cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId])

  const handleDelete = async () => {
    if (!orderId) return
    setIsDeleting(true)
    try {
      await deleteOrder(orderId)
      toast.success("Ordine eliminato")
      router.push("/orders")
    } catch (error) {
      console.error("Errore nell'eliminazione dell'ordine:", error)
      toast.error("Impossibile eliminare l'ordine")
      setIsDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-96 items-center justify-center p-6">
        <p className="text-muted-foreground">{t("common.loading")}</p>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="flex min-h-96 items-center justify-center p-6">
        <div className="text-center">
          <p className="mb-4 text-lg font-medium text-destructive">
            {t("clientDetail.notFound")}
          </p>
          <Button variant="default" onClick={() => router.back()}>
            {t("common.back")}
          </Button>
        </div>
      </div>
    )
  }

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
                  <BreadcrumbLink href="/orders">Ordini</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>{order.code || `#${String(order.id).slice(0, 8)}`}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        <div className="mx-auto w-full max-w-6xl space-y-6 p-6">
          <div className="flex items-center justify-between gap-4">
            <Button variant="outline" onClick={() => router.back()} className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              {t("common.back")}
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" aria-label="Azioni ordine">
                  <MoreVertical className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setEditOpen(true)} className="gap-2">
                  <Pencil className="h-4 w-4" />
                  Modifica
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => setDeleteOpen(true)}
                  className="gap-2 text-destructive focus:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                  Elimina
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <OrderDetail order={order} />

          {/* Modale modifica ordine */}
          <OrderWizardModal
          
           open={editOpen}
            onOpenChange={(open) => {
              setEditOpen(open)
              if (!open) loadOrder()
            }}
            onCreated={(createdOrder) => {
              setOrder(createdOrder)
            }}
          
          />

          {/* Dialog conferma eliminazione */}
          <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Elimina ordine</DialogTitle>
                <DialogDescription>
                  Sei sicuro di voler eliminare l&apos;ordine{" "}
                  <strong>{order.code || `#${String(order.id).slice(0, 8)}`}</strong>?
                  L&apos;operazione non può essere annullata.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDeleteOpen(false)}
                  disabled={isDeleting}
                >
                  Annulla
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={handleDelete}
                  disabled={isDeleting}
                >
                  {isDeleting ? "Eliminazione..." : "Elimina"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}