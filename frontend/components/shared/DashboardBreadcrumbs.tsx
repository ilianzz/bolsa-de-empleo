"use client";

import { usePathname } from "next/navigation";
import { Breadcrumbs } from "./Breadcrumbs";

const LABEL_MAP: Record<string, string> = {
  "admin": "Admin",
  "egresado": "Egresado",
  "empresa": "Empresa",
  "consultor": "Consultor",
  "egresados": "Egresados",
  "empresas": "Empresas",
  "convocatorias": "Convocatorias",
  "contratos": "Contratos",
  "carreras": "Carreras",
  "categorias": "Categorías",
  "campos-dinamicos": "Campos Dinámicos",
  "encuestas": "Encuestas",
  "solicitudes-registro": "Solicitudes",
  "indicadores-cna": "Indicadores CNA",
  "cna-indicadores": "Indicadores CNA",
  "rendimiento": "Rendimiento",
  "medidor-encuestas": "Medidor Encuestas",
  "carousel": "Carrusel",
  "videos": "Videos",
  "logs": "Logs",
  "documentaciones": "Documentaciones",
  "postulaciones": "Postulaciones",
  "mi-informacion": "Mi Información",
  "mi-perfil-publico": "Mi Perfil Público",
  "guardados": "Guardados",
  "perfil": "Perfil",
  "nueva": "Nueva",
};

export function DashboardBreadcrumbs() {
  const pathname = usePathname();
  const parts = pathname.split("/").filter(Boolean);

  const dashboardIdx = parts.indexOf("dashboard");
  if (dashboardIdx === -1) return null;

  const relevant = parts.slice(dashboardIdx + 1);
  const items = relevant.map((part, i) => {
    const href = "/" + parts.slice(0, dashboardIdx + 2 + i).join("/");
    const label = LABEL_MAP[part] || decodeURIComponent(part.charAt(0).toUpperCase() + part.slice(1).replace(/-/g, " "));
    const isLast = i === relevant.length - 1;
    return { label, href: isLast ? undefined : href };
  });

  return <Breadcrumbs items={items} />;
}
