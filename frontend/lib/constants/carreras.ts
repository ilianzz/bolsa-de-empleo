export type NivelCarrera = "tecnico_profesional" | "tecnologico" | "profesional" | "especialista";

export interface CarreraEntry {
    nivel: NivelCarrera;
    value: string;
    label: string;
}

export const CARRERAS_UNIPUTUMAYO: CarreraEntry[] = [
    // CICLO TÉCNICO
    { nivel: "tecnico_profesional", value: "Técnica Profesional en Operación de Proyectos Agropecuarios Ecológicos", label: "Técnica Profesional en Operación de Proyectos Agropecuarios Ecológicos" },
    { nivel: "tecnico_profesional", value: "Técnica Profesional en Operación de Proyectos de Biocomercio", label: "Técnica Profesional en Operación de Proyectos de Biocomercio" },
    // CICLO TECNOLÓGICO
    { nivel: "tecnologico", value: "Tecnología Administración y Contabilidad Sistematizada", label: "Tecnología Administración y Contabilidad Sistematizada" },
    { nivel: "tecnologico", value: "Tecnología en Programación y Sistemas", label: "Tecnología en Programación y Sistemas" },
    { nivel: "tecnologico", value: "Tecnología Agraria", label: "Tecnología Agraria" },
    { nivel: "tecnologico", value: "Tecnología en Educación Física", label: "Tecnología en Educación Física" },
    { nivel: "tecnologico", value: "Tecnología en Minas", label: "Tecnología en Minas" },
    { nivel: "tecnologico", value: "Tecnología Ambiental", label: "Tecnología Ambiental" },
    { nivel: "tecnologico", value: "Tecnología en Saneamiento Ambiental", label: "Tecnología en Saneamiento Ambiental" },
    { nivel: "tecnologico", value: "Tecnología Forestal", label: "Tecnología Forestal" },
    { nivel: "tecnologico", value: "Tecnología en Recursos Forestales", label: "Tecnología en Recursos Forestales" },
    { nivel: "tecnologico", value: "Tecnología en Gestión Contable", label: "Tecnología en Gestión Contable" },
    { nivel: "tecnologico", value: "Tecnología en Gestión Empresarial", label: "Tecnología en Gestión Empresarial" },
    { nivel: "tecnologico", value: "Tecnología en Gestión Empresarial y de la Innovación", label: "Tecnología en Gestión Empresarial y de la Innovación" },
    { nivel: "tecnologico", value: "Tecnología en Desarrollo de Software", label: "Tecnología en Desarrollo de Software" },
    { nivel: "tecnologico", value: "Tecnología en Obras Civiles", label: "Tecnología en Obras Civiles" },
    { nivel: "tecnologico", value: "Tecnología en Producción Agroindustrial", label: "Tecnología en Producción Agroindustrial" },
    { nivel: "tecnologico", value: "Tecnología en Gestión Agropecuaria Ecológica", label: "Tecnología en Gestión Agropecuaria Ecológica" },
    { nivel: "tecnologico", value: "Tecnología en Gestión Sostenible de la Biodiversidad y el Biocomercio", label: "Tecnología en Gestión Sostenible de la Biodiversidad y el Biocomercio" },
    { nivel: "tecnologico", value: "Tecnología en Gestión Comercial", label: "Tecnología en Gestión Comercial" },
    // CICLO PROFESIONAL
    { nivel: "profesional", value: "Ingeniería Ambiental", label: "Ingeniería Ambiental" },
    { nivel: "profesional", value: "Ingeniería de Sistemas", label: "Ingeniería de Sistemas" },
    { nivel: "profesional", value: "Administración de Empresas", label: "Administración de Empresas" },
    { nivel: "profesional", value: "Ingeniería Forestal", label: "Ingeniería Forestal" },
    { nivel: "profesional", value: "Ingeniería Civil", label: "Ingeniería Civil" },
    { nivel: "profesional", value: "Ingeniería Agroindustrial", label: "Ingeniería Agroindustrial" },
    { nivel: "profesional", value: "Contaduría Pública", label: "Contaduría Pública" },
    { nivel: "profesional", value: "Administración de Negocios Internacionales", label: "Administración de Negocios Internacionales" },
    // ESPECIALIZACIÓN TECNOLÓGICA
    { nivel: "especialista", value: "Especialización Tecnológica en Gerencia de Mypimes", label: "Especialización Tecnológica en Gerencia de Mypimes" },
    { nivel: "especialista", value: "Especialización Tecnológica en Formulación y Evaluación de Proyectos de Inversión", label: "Especialización Tecnológica en Formulación y Evaluación de Proyectos de Inversión" },
];

export const NIVEL_LABELS: Record<NivelCarrera, string> = {
    tecnico_profesional: "Ciclo Técnico",
    tecnologico: "Ciclo Tecnológico",
    profesional: "Ciclo Profesional",
    especialista: "Especialización Tecnológica",
};

export const NIVEL_STYLES: Record<NivelCarrera, { color: string; bg: string; border: string }> = {
    tecnico_profesional: { color: "text-orange-600", bg: "bg-orange-50", border: "border-orange-200" },
    tecnologico: { color: "text-blue-600", bg: "bg-blue-50", border: "border-blue-200" },
    profesional: { color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-200" },
    especialista: { color: "text-purple-600", bg: "bg-purple-50", border: "border-purple-200" },
};

export const CARRERA_COLORS: Record<string, { bg: string; text: string; border: string }> = {
    // Ciclo Técnico (tonos naranja/ámbar)
    'Técnica Profesional en Operación de Proyectos Agropecuarios Ecológicos': { bg: 'bg-orange-100', text: 'text-orange-800', border: 'border-orange-300' },
    'Técnica Profesional en Operación de Proyectos de Biocomercio': { bg: 'bg-amber-100', text: 'text-amber-800', border: 'border-amber-300' },
    // Ciclo Tecnológico (tonos azul/cián)
    'Tecnología en Gestión de Empresas Agropecuarias': { bg: 'bg-sky-100', text: 'text-sky-800', border: 'border-sky-300' },
    'Tecnología en Gestión de Mercados Agropecuarios': { bg: 'bg-cyan-100', text: 'text-cyan-800', border: 'border-cyan-300' },
    'Tecnología en Desarrollo de Software': { bg: 'bg-blue-100', text: 'text-blue-800', border: 'border-blue-300' },
    'Tecnología en Gestión de Redes y Seguridad Informática': { bg: 'bg-indigo-100', text: 'text-indigo-800', border: 'border-indigo-300' },
    'Tecnología en Gestión Administrativa': { bg: 'bg-teal-100', text: 'text-teal-800', border: 'border-teal-300' },
    'Tecnología en Gestión Contable y Financiera': { bg: 'bg-emerald-100', text: 'text-emerald-800', border: 'border-emerald-300' },
    'Tecnología en Gestión del Talento Humano': { bg: 'bg-violet-100', text: 'text-violet-800', border: 'border-violet-300' },
    'Tecnología en Gestión de Mercados y Negocios': { bg: 'bg-fuchsia-100', text: 'text-fuchsia-800', border: 'border-fuchsia-300' },
    'Tecnología en Gestión de Proyectos': { bg: 'bg-rose-100', text: 'text-rose-800', border: 'border-rose-300' },
    'Tecnología en Gestión de la Producción Agrícola': { bg: 'bg-lime-100', text: 'text-lime-800', border: 'border-lime-300' },
    'Tecnología en Gestión de la Producción Pecuaria': { bg: 'bg-green-100', text: 'text-green-800', border: 'border-green-300' },
    'Tecnología en Gestión Agroambiental': { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
    'Tecnología en Procesamiento de Alimentos': { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200' },
    'Tecnología en Gestión del Recurso Hídrico': { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200' },
    'Tecnología en Gestión de Sistemas de Gestión de Calidad': { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
    'Tecnología en Gestión de Sistemas de Información Geográfica': { bg: 'bg-stone-100', text: 'text-stone-800', border: 'border-stone-300' },
    // Ciclo Profesional (tonos esmeralda/verde)
    'Ingeniería de Sistemas': { bg: 'bg-blue-100', text: 'text-blue-800', border: 'border-blue-300' },
    'Ingeniería Ambiental': { bg: 'bg-green-100', text: 'text-green-800', border: 'border-green-300' },
    'Administración de Empresas': { bg: 'bg-emerald-100', text: 'text-emerald-800', border: 'border-emerald-300' },
    'Contaduría Pública': { bg: 'bg-teal-100', text: 'text-teal-800', border: 'border-teal-300' },
    'Medicina Veterinaria y Zootecnia': { bg: 'bg-amber-100', text: 'text-amber-800', border: 'border-amber-300' },
    'Ingeniería Agroforestal': { bg: 'bg-lime-100', text: 'text-lime-800', border: 'border-lime-300' },
    'Sociología': { bg: 'bg-violet-100', text: 'text-violet-800', border: 'border-violet-300' },
    'Trabajo Social': { bg: 'bg-rose-100', text: 'text-rose-800', border: 'border-rose-300' },
    // Especializaciones (tonos púrpura)
    'Especialización Tecnológica en Gestión de Proyectos': { bg: 'bg-purple-100', text: 'text-purple-800', border: 'border-purple-300' },
    'Especialización Tecnológica en Gestión de Seguridad Informática': { bg: 'bg-fuchsia-100', text: 'text-fuchsia-800', border: 'border-fuchsia-300' },
};