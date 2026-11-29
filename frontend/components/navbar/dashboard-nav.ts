import {
  LayoutDashboard, GraduationCap, Briefcase, Building2, BookOpen,
  ClipboardList, UserPlus, Home, FileText, Bookmark, FileUser,
  BarChart3, Tags, Image, Video, Settings, History, PieChart, Eye,
  Gauge, ClipboardCheck, Layers, BookMarked, Send,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  exact?: boolean;
  badgeKey?: string;
  children?: NavItem[];
}

export function getNavItems(role: string, t: (key: string) => string): NavItem[] {
  const items: Record<string, NavItem[]> = {
    admin: [
      { href: "/", label: t("goHome"), icon: Home, exact: true },
      { href: "/dashboard/admin", label: t("dashboard"), icon: LayoutDashboard, exact: true },
      { href: "/dashboard/admin/egresados", label: t("graduates"), icon: GraduationCap },
      { href: "/dashboard/admin/convocatorias", label: t("jobs"), icon: Briefcase, badgeKey: "convocatorias_pendientes" },
      { href: "/dashboard/admin/empresas", label: t("companies"), icon: Building2, badgeKey: "empresas_pendientes" },
      { href: "/dashboard/admin/contratos", label: t("contracts"), icon: FileText },
      { href: "/dashboard/admin/carreras", label: t("careers"), icon: BookOpen },
      { href: "/dashboard/admin/categorias", label: t("categories"), icon: Tags },
      {
        href: "/dashboard/admin/campos-dinamicos",
        label: t("fields"),
        icon: ClipboardList,
        children: [
          { href: "/dashboard/admin/campos-dinamicos?tipo=egresado", label: t("fieldGraduates"), icon: GraduationCap },
          { href: "/dashboard/admin/campos-dinamicos?tipo=empresa", label: t("fieldCompanies"), icon: Building2 },
          { href: "/dashboard/admin/campos-dinamicos?tipo=convocatoria", label: t("fieldJobs"), icon: Briefcase },
        ],
      },
      {
        href: "/dashboard/admin/encuestas",
        label: t("surveys"),
        icon: ClipboardCheck,
        children: [
          { href: "/dashboard/admin/encuestas/egresados", label: t("surveyGraduates"), icon: GraduationCap },
          { href: "/dashboard/admin/encuestas/empresas", label: t("surveyCompanies"), icon: Building2 },
        ],
      },
      { href: "/dashboard/admin/solicitudes-registro", label: t("requests"), icon: UserPlus, badgeKey: "solicitudes_pendientes" },
      { href: "/dashboard/admin/indicadores-cna", label: t("cnaReports"), icon: BarChart3 },
      { href: "/dashboard/admin/rendimiento", label: t("performance"), icon: Gauge },
      {
        href: "/dashboard/admin/medidor-encuestas", label: t("surveyMeter"), icon: PieChart,
      },
      {
        href: "/dashboard/admin/carousel",
        label: t("content"),
        icon: Layers,
        children: [
          { href: "/dashboard/admin/carousel", label: t("carousel"), icon: Image },
          { href: "/dashboard/admin/videos", label: t("videos"), icon: Video },
        ],
      },
      { href: "/dashboard/admin/logs", label: t("activityLogs"), icon: History },
      { href: "/dashboard/admin/documentaciones", label: t("documentation"), icon: BookMarked },
    ],
    egresado: [
      { href: "/", label: t("goHome"), icon: Home, exact: true },
      { href: "/dashboard/egresado", label: t("dashboard"), icon: LayoutDashboard, exact: true, badgeKey: "encuestas_pendientes" },
      { href: "/dashboard/egresado/convocatorias", label: t("jobs"), icon: Briefcase, badgeKey: "convocatorias_nuevas" },
      { href: "/dashboard/egresado/postulaciones", label: t("applications"), icon: Send, badgeKey: "postulaciones_activas" },
      { href: "/dashboard/egresado/contratos", label: t("contracts"), icon: FileText },
      { href: "/dashboard/egresado/guardados", label: t("saved"), icon: Bookmark },
      { href: "/dashboard/egresado/mi-informacion", label: t("myInfo"), icon: FileUser },
      { href: "/dashboard/egresado/mi-perfil-publico", label: t("myPublicProfile"), icon: Eye },
      { href: "/dashboard/egresado/documentaciones", label: t("documentation"), icon: BookMarked },
    ],
    empresa: [
      { href: "/", label: t("goHome"), icon: Home, exact: true },
      { href: "/dashboard/empresa", label: t("dashboard"), icon: LayoutDashboard, exact: true, badgeKey: "encuestas_pendientes" },
      { href: "/dashboard/empresa/convocatorias", label: t("jobs"), icon: Briefcase, badgeKey: "postulantes_nuevos" },
      { href: "/dashboard/empresa/contratos", label: t("contracts"), icon: FileText },
      { href: "/dashboard/empresa/perfil", label: t("profile"), icon: Building2 },
      { href: "/dashboard/empresa/documentaciones", label: t("documentation"), icon: BookMarked },
    ],
    consultor: [
      { href: "/", label: t("goHome"), icon: Home, exact: true },
      { href: "/dashboard/consultor", label: t("dashboard"), icon: LayoutDashboard, exact: true },
      { href: "/dashboard/consultor/indicadores-cna", label: t("cnaReports"), icon: BarChart3 },
      {
        href: "/dashboard/consultor/medidor-encuestas",
        label: t("surveyMeter"),
        icon: PieChart,
        children: [
          { href: "/dashboard/consultor/medidor-encuestas/egresados", label: t("surveyGraduates"), icon: GraduationCap },
          { href: "/dashboard/consultor/medidor-encuestas/empresas", label: t("surveyCompanies"), icon: Building2 },
        ],
      },
      { href: "/dashboard/consultor/logs", label: t("activityLogs"), icon: History },
      { href: "/dashboard/consultor/documentaciones", label: t("documentation"), icon: BookMarked },
    ],
  };
  return items[role] || [];
}

export function getRoleLabel(role: string, t: (key: string) => string): string {
  const labels: Record<string, string> = {
    admin: t("admin"),
    egresado: t("graduate"),
    empresa: t("company"),
    consultor: t("consultant"),
  };
  return labels[role] || role;
}

export function getUserInitial(user: { email?: string; nombre?: string } | null): string {
  if (user?.nombre) return user.nombre[0].toUpperCase();
  if (user?.email) return user.email[0].toUpperCase();
  return "U";
}

export function navItemClasses(active: boolean, layout: "topbar" | "sidebar" | "mobile" = "sidebar", collapsed = false): string {
  const base = "transition-colors";
  const activeCls = "nav-item-active";
  const idleCls = "nav-item";

  if (layout === "topbar") {
    return `${base} flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg relative min-w-[60px] group ${
      active ? activeCls : idleCls
    }`;
  }

  if (layout === "mobile") {
    return `${base} flex flex-col items-center gap-1 p-3 rounded-xl ${
      active ? activeCls : idleCls
    }`;
  }

  if (collapsed) {
    return `${base} flex items-center justify-center p-3 rounded-2xl w-full ${
      active ? activeCls : idleCls
    }`;
  }

  return `${base} flex items-center gap-3 px-4 py-3 rounded-2xl w-full ${
    active ? activeCls : idleCls
  }`;
}
