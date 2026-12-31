"use client"
import * as React from "react"
import {
  User,
  FileUser,
  HandPlatter,
  Receipt,
  ListCheck,
  HandCoins,
  Calendar,
  Home,
  Scale,

} from "lucide-react"
import { NavMain } from "@/components/sidebar/nav-main"
import { NavEntities } from "@/components/sidebar/nav-entities"
import { NavUser } from "@/components/sidebar/nav-user"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar"
// This is sample data.
const data = {
  entities: [
      {
      name: "Home",
          url: "/dashboard",
      icon: Home,
    },
    {
      name: "Clienti",
          url: "/clients",
      icon: User,
    },
    {
      name: "Soggetti",
      url: "/subjects",
      icon: FileUser,
    },
        {
      name: "Servizi",
      url: "/services",
      icon: HandPlatter,
    },
           {
      name: "Ordini",
      url: "/orders",
      icon: Receipt,
    },
               {
      name: "Pratiche",
      url: "/practices",
      icon: ListCheck,
    },
                {
      name: "Pagamenti",
      url: "/payments",
      icon: HandCoins,
    },

    {name:"Fatture", url: "/invoices", icon: Receipt},
    {name: "Calendario", url: "/calendar", icon: Calendar},
       {
      name: "Finanza",
          url: "/finance",
      icon: Scale,
    },
  
  ]
}
export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="icon" {...props}>

      <SidebarContent>
   
        <NavEntities entities={data.entities} />
      </SidebarContent>

      <SidebarRail />
    </Sidebar>
  )
}
