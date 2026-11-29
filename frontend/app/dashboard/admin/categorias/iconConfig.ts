import {
    Stethoscope, Briefcase, CodeXml, Store, PieChart,
    ClipboardList, HardHat, GraduationCap, Scale, Palette,
    Wrench, Users, Landmark, HeartPulse, Building2, Microscope,
    Cpu, Globe, Database, Smartphone, Activity, Baby,
    FileText, Presentation, TrendingUp, School, Backpack,
    Book, Shovel, Cog, Hammer, Gavel, Handshake,
    Music, Camera, Film, Leaf, Truck, Car, Home, Tag,
} from "lucide-react";

export const COLORES_PRESET = [
    "#003B2D", "#F5A623", "#3B82F6", "#EF4444", "#8B5CF6",
    "#10B981", "#F59E0B", "#6366F1", "#EC4899", "#14B8A6",
];

export const ICONS_BY_AREA = [
    { area: "Salud", icons: [Stethoscope, HeartPulse, Microscope, Activity, Baby] },
    { area: "Administración y Negocios", icons: [Briefcase, Building2, PieChart, Landmark, FileText, Presentation, TrendingUp] },
    { area: "Sistemas y Tecnología", icons: [CodeXml, Cpu, Globe, Database, Smartphone, Users] },
    { area: "Comercio y Ventas", icons: [Store, Tag] },
    { area: "Proyectos y Gestión", icons: [ClipboardList, Handshake] },
    { area: "Ingeniería y Construcción", icons: [HardHat, Wrench, Shovel, Cog, Hammer] },
    { area: "Educación", icons: [GraduationCap, School, Backpack, Book] },
    { area: "Legal y Social", icons: [Scale, Gavel, Users] },
    { area: "Artes y Diseño", icons: [Palette, Music, Camera, Film] },
    { area: "Otros", icons: [Leaf, Truck, Car, Home] },
];

export const ICON_COMPONENTS: Record<string, React.ComponentType<{ size?: number }>> = {
    Stethoscope, HeartPulse, Microscope, Activity, Baby,
    Briefcase, Building2, PieChart, Landmark, FileText, Presentation, TrendingUp,
    CodeXml, Cpu, Globe, Database, Smartphone, Users,
    Store, Tag, ClipboardList, Handshake,
    HardHat, Wrench, Shovel, Cog, Hammer,
    GraduationCap, School, Backpack, Book,
    Scale, Gavel, Palette, Music, Camera, Film,
    Leaf, Truck, Car, Home,
};
