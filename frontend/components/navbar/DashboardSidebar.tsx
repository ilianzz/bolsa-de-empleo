"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { getNavItems, navItemClasses } from "@/components/navbar/dashboard-nav";
import { PanelRightOpen, PanelRightClose, ChevronDown, ChevronUp } from "lucide-react";
import { useThemePreferences } from "@/context/ThemeContext";
import { Tooltip } from "@/components/ui/tooltip";
import { useState, useEffect, useRef, useMemo } from "react";

const navLabels: Record<string, string> = {
  brand: "UniPutumayo",
  openMenu: "Abrir menú",
  closeMenu: "Cerrar menú",
  goHome: "Ir a Inicio",
  dashboard: "Dashboard",
  graduates: "Egresados",
  jobs: "Convocatorias",
  companies: "Empresas",
  contracts: "Contratos",
  careers: "Carreras",
  categories: "Categorías",
  fields: "Campos",
  fieldGraduates: "Egresados",
  fieldCompanies: "Empresas",
  fieldJobs: "Convocatorias",
  surveys: "Encuestas",
  surveyGraduates: "Encuesta egresados",
  surveyCompanies: "Encuesta empresas",
  requests: "Solicitudes",
  cnaReports: "Reportes CNA",
  performance: "Rendimiento",
  surveyMeter: "Medidor de Encuestas",
  content: "Contenido",
  carousel: "Carrusel",
  videos: "Videos",
  activityLogs: "Logs de Actividad",
  documentation: "Documentaciones",
  myInfo: "Mi Info",
  myPublicProfile: "Mi Perfil Público",
  profile: "Perfil",
  applications: "Postulaciones",
  saved: "Guardados",
  admin: "Administrador",
  graduate: "Egresado",
  company: "Empresa",
  consultant: "Consultor",
};

const translateNavLabel = (key: string) => navLabels[key] || key;

interface DashboardSidebarProps {
  userRole: string;
  counts?: Record<string, number>;
  unacknowledgedBadges?: Set<string>;
  acknowledgeBadge?: (badgeKey: string) => void;
  hasNewNotifications?: boolean;
}

export default function DashboardSidebar({ userRole: role, counts = {}, unacknowledgedBadges, acknowledgeBadge, hasNewNotifications }: DashboardSidebarProps) {
  const pathname = usePathname();
  const { theme } = useThemePreferences();
  const navItems = useMemo(() => getNavItems(role, translateNavLabel), [role]);
  const activeExpandedMenus = useMemo(() => {
    const activeMenus: Record<string, boolean> = {};
    const isRouteActive = (href: string, exact?: boolean) => {
      const route = href.split("?")[0];
      return exact ? pathname === route : pathname.startsWith(route);
    };

    navItems.forEach((item) => {
      const hasActiveChild = item.children?.some((child) => {
        const childActive = isRouteActive(child.href, child.exact);
        const hasActiveSubChild = child.children?.some((sub) => isRouteActive(sub.href, sub.exact));
        if (hasActiveSubChild) activeMenus[child.href] = true;
        return childActive || hasActiveSubChild;
      });
      if (hasActiveChild) activeMenus[item.href] = true;
    });

    return activeMenus;
  }, [navItems, pathname]);
  const [collapsed, setCollapsed] = useState(false);
  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({});
  const navRef = useRef<HTMLElement>(null);

  const isActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  };

  const isMenuExpanded = (href: string) => expandedMenus[href] ?? activeExpandedMenus[href] ?? false;

  useEffect(() => {
    const stored = localStorage.getItem("sidebarCollapsed");
    if (stored === "true") setCollapsed(true);
  }, []);

  useEffect(() => {
    localStorage.setItem("sidebarCollapsed", String(collapsed));
  }, [collapsed]);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const saved = sessionStorage.getItem("sidebarScrollTop");
    if (saved) nav.scrollTop = Number(saved);
    const onScroll = () => sessionStorage.setItem("sidebarScrollTop", String(nav.scrollTop));
    nav.addEventListener("scroll", onScroll, { passive: true });
    return () => nav.removeEventListener("scroll", onScroll);
  }, []);

  const toggleMenu = (href: string) => {
    setExpandedMenus((prev) => ({
      ...prev,
      [href]: !(prev[href] ?? activeExpandedMenus[href] ?? false),
    }));
  };

  const asideClasses = [
    "hidden lg:flex flex-col border-r border-gray-500 sticky top-0 h-screen overflow-y-auto custom-scrollbar-subtle transition-all duration-300 z-40",
    collapsed ? "lg:w-16 xl:w-16" : "lg:w-56 xl:w-64",
    "bg-[var(--sidebar-bg, #f4f2ee)] dark:bg-surface text-foreground",
  ].join(" ");

  return (
    <aside className={asideClasses}>
        <div className={`px-4 py-3 border-b border-gray-500 flex items-center ${collapsed ? "justify-center" : "justify-between gap-2"}`}>
          {collapsed ? (
            <div className="relative group flex items-center justify-center">
              <div className="transition-opacity duration-200 group-hover:opacity-0">
                <div className={`size-10 rounded-xl flex items-center justify-center relative ${theme === 'dark' ? 'bg-white/10 backdrop-blur-sm ring-1 ring-white/20' : 'bg-brand-dark/10'}`}>
                  <Image src="/img_uniputumayo/logo.svg" alt="Logo" width={32} height={32} className="size-7 object-contain" />
                  {hasNewNotifications && (
                    <span className="absolute -top-1 -right-1 size-3.5 rounded-full bg-red-500 border-2 border-background" />
                  )}
                </div>
              </div>
              <button 
                type="button" 
                onClick={() => setCollapsed(false)} 
                className="cursor-pointer absolute inset-0 flex items-center justify-center rounded-xl text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100 transition-all duration-200 bg-surface/50 backdrop-blur-sm"
                title={"Abrir menú"}
              >
                <PanelRightClose size={20} strokeWidth={1.25} />
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center min-w-0 gap-2">
                <Link href={`/dashboard/${role}`} className="flex items-center gap-3 min-w-0">
              <div className={`size-10 rounded-xl flex items-center justify-center relative ${theme === 'dark' ? 'bg-white/10 backdrop-blur-sm ring-1 ring-white/20' : 'bg-brand-dark/10'}`}>
                <Image src="/img_uniputumayo/logo.svg" alt="Logo" width={32} height={32} className="size-7 object-contain" />
                {hasNewNotifications && (
                  <span className="absolute -top-1 -right-1 size-3.5 rounded-full bg-red-500 border-2 border-background" />
                )}
              </div>
                  <p className="text-sm font-bold text-foreground leading-tight truncate">{"UniPutumayo"}</p>
                </Link>
              </div>
              <button 
                type="button" 
                onClick={() => setCollapsed(true)} 
                className="cursor-pointer p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-(--nav-hover-bg) transition-colors shrink-0"
                title={"Cerrar menú"}
              >
                <PanelRightOpen size={16} strokeWidth={1.25} />
              </button>
            </>
          )}
        </div>

        <nav ref={navRef} className="p-3 space-y-1 flex-1 overflow-y-auto custom-scrollbar-subtle">
          {navItems.map(({ href, label, icon: Icon, exact, badgeKey, children }) => {
            const active = isActive(href, exact);
            const badge = badgeKey ? counts[badgeKey] : 0;
            const hasChildren = children && children.length > 0;
            return (
              <div key={href}>
              <Tooltip label={label} disabled={!collapsed}>
                {hasChildren ? (
                  <button
                    type="button"
                    onClick={() => {
                      toggleMenu(href);
                      if (badgeKey && acknowledgeBadge) acknowledgeBadge(badgeKey);
                    }}
                    className={`${navItemClasses(active, "sidebar", collapsed)} relative`}
                  >
                    <div className="relative">
                      <Icon size={18} />
                      {badge > 0 && (
                        <span className="absolute -top-2 -right-2 min-w-4 h-4 px-1 inline-flex items-center justify-center rounded-full text-white text-[8px] font-black bg-red-500 leading-none">
                          {badge > 99 ? "99+" : badge}
                        </span>
                      )}
                    </div>
                    {!collapsed && (
                      <>
                        <span className="text-sm font-semibold">{label}</span>
                        <div className="flex-1" />
                        {isMenuExpanded(href) ? <ChevronUp size={16} strokeWidth={1.5} /> : <ChevronDown size={16} strokeWidth={1.5} />}
                      </>
                    )}
                  </button>
                ) : (
                  <Link
                    href={href}
                    onClick={() => { if (badgeKey && acknowledgeBadge) acknowledgeBadge(badgeKey); }}
                    className={`${navItemClasses(active, "sidebar", collapsed)} relative`}
                    aria-current={active ? "page" : undefined}
                  >
                    <div className="relative">
                      <Icon size={18} />
                      {badge > 0 && (
                        <span className="absolute -top-2 -right-2 min-w-4 h-4 px-1 inline-flex items-center justify-center rounded-full text-white text-[8px] font-black bg-red-500 leading-none">
                          {badge > 99 ? "99+" : badge}
                        </span>
                      )}
                    </div>
                    {!collapsed && (
                      <span className="text-sm font-semibold">{label}</span>
                    )}
                  </Link>
                )}
              </Tooltip>

                {!collapsed && hasChildren && isMenuExpanded(href) && (
                  <div className="ml-8 mt-1 space-y-1 border-l-2 border-gray-500 pl-3">
                    {children!.map((child) => {
                      const childActive = isActive(child.href, child.exact);
                      const ChildIcon = child.icon;
                      const childHasChildren = child.children && child.children.length > 0;
                      return (
                        <div key={child.href}>
                          {childHasChildren ? (
                            <button
                              type="button"
                              onClick={() => toggleMenu(child.href)}
                              className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                                childActive
                                  ? "text-[var(--nav-active-fg)] bg-[var(--nav-active-bg)]"
                                  : "text-muted-foreground hover:text-foreground hover:bg-[var(--nav-hover-bg)]"
                              }`}
                            >
                              {ChildIcon && <ChildIcon size={14} />}
                              <span>{child.label}</span>
                              <div className="flex-1" />
                              {isMenuExpanded(child.href) ? <ChevronUp size={16} strokeWidth={1.5} /> : <ChevronDown size={16} strokeWidth={1.5} />}
                            </button>
                          ) : (
                            <Link
                              href={child.href}
                              className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                                childActive
                                  ? "text-[var(--nav-active-fg)] bg-[var(--nav-active-bg)]"
                                  : "text-muted-foreground hover:text-foreground hover:bg-[var(--nav-hover-bg)]"
                              }`}
                              aria-current={childActive ? "page" : undefined}
                            >
                              {ChildIcon && <ChildIcon size={14} />}
                              {child.label}
                            </Link>
                          )}

                          {childHasChildren && isMenuExpanded(child.href) && (
                            <div className="ml-4 mt-1 space-y-1 border-l-2 border-gray-500 pl-3">
                              {child.children!.map((subChild) => {
                                const subActive = isActive(subChild.href, subChild.exact);
                                const SubIcon = subChild.icon;
                                return (
                                  <Link
                                    key={subChild.href}
                                    href={subChild.href}
                                    className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                                      subActive
                                        ? "text-[var(--nav-active-fg)] bg-[var(--nav-active-bg)]"
                                        : "text-muted-foreground hover:text-foreground hover:bg-[var(--nav-hover-bg)]"
                                    }`}
                                    aria-current={subActive ? "page" : undefined}
                                  >
                                    {SubIcon && <SubIcon size={12} />}
                                    {subChild.label}
                                  </Link>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
    </aside>
  );
}
