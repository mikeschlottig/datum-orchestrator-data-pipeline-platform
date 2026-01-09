import React from "react";
import {
  GitMerge,
  Database,
  History,
  LayoutDashboard,
  Box,
  Plug2
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarGroupLabel,
} from "@/components/ui/sidebar";
const NAV_ITEMS = [
  { title: "Overview", icon: LayoutDashboard, url: "/" },
  { title: "Graph View", icon: GitMerge, url: "/graph" },
  { title: "Asset Catalog", icon: Database, url: "/assets" },
  { title: "Run History", icon: History, url: "/runs" },
  { title: "Integrations", icon: Plug2, url: "/integrations" },
];
export function AppSidebar(): JSX.Element {
  const location = useLocation();
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b h-14 flex items-center justify-center">
        <Link to="/" className="flex items-center gap-2 px-2">
          <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Box className="size-5" />
          </div>
          <span className="font-semibold text-lg truncate group-data-[collapsible=icon]:hidden">
            Datum
          </span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Orchestration</SidebarGroupLabel>
          <SidebarMenu>
            {NAV_ITEMS.map((item) => (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  asChild
                  isActive={location.pathname === item.url}
                  tooltip={item.title}
                >
                  <Link to={item.url}>
                    <item.icon />
                    <span>{item.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t p-4">
        <div className="flex items-center gap-2 group-data-[collapsible=icon]:hidden">
          <div className="size-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs text-muted-foreground font-medium">System Online</span>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}