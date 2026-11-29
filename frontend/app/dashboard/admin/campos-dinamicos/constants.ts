// IMPORTACIONES - Todos los iconos son de Lucide React (gratuito, MIT license)
import { 
    User, Mail, Phone, MapPin, Briefcase, GraduationCap, 
    FileText, Award, Globe, Link, Heart, Info, 
    Settings, Star, Book, Shield, Zap, Target,
    Map, Building2, Building, Home, Landmark, 
    Calendar, Clock, CalendarDays, CalendarRange,
    BookOpen, BookMarked, Library,
    FileBadge, FileCheck, FilePlus, FileSearch,
    BadgeCheck, BadgePlus, Medal,
    Trophy, Rocket, Lightbulb, Sparkles,
    Users, UserCheck, UserPlus, UserCog,
    Laptop, Monitor, Code, Terminal, Cpu,
    Wallet, CreditCard, DollarSign, Banknote,
    Search, Filter, ListFilter, SortAsc,
    ChevronRight, ChevronDown, ArrowRight, ArrowUpRight,
    FolderOpen, FolderPlus, Database, Server,
    PenTool, Pencil, Edit3, Pen,
    Palette, Paintbrush, Wand2, Shapes,
    Handshake, MessageSquare, MessagesSquare, MessageCircle,
    ThumbsUp, ThumbsDown, CheckCircle2, XCircle,
    AlertCircle, AlertTriangle, HelpCircle,
    BriefcaseBusiness, Construction, Factory,
    Car, Truck, Plane, Train,
    Sun, Moon, Cloud, Wind,
    TreePine, Leaf, Flower2, Mountain,
    Stethoscope, Scale as ScaleIcon, Gavel, Hammer,
    Cog, Wrench,
    Clipboard, ClipboardCheck, ClipboardList,
    IdCard, Key, Fingerprint,
    School, University, LibraryBig,
    ChartBar, ChartLine, ChartPie, TrendingUp,
    Presentation, Video, Tv,
    PhoneCall, PhoneForwarded, PhoneIncoming, PhoneOutgoing,
    AtSign, Hash, Percent, Slash,
    CircleDollarSign, Receipt, Ticket, Tag,
    Package, Box, Layers, PackageCheck,
    Circle, CheckSquare, ToggleLeft, ToggleRight, Grid,
} from "lucide-react";

// CONSTANTES - Iconos disponibles para campos dinamicos (todos gratuitos de Lucide)
export const ICONOS_DISPONIBLES = [
    // Identidad y contacto
    { name: "User", Icon: User },
    { name: "Mail", Icon: Mail },
    { name: "Phone", Icon: Phone },
    { name: "AtSign", Icon: AtSign },
    { name: "UserCheck", Icon: UserCheck },
    { name: "UserPlus", Icon: UserPlus },
    { name: "UserCog", Icon: UserCog },
    { name: "IdCard", Icon: IdCard },
    { name: "Fingerprint", Icon: Fingerprint },
    { name: "Key", Icon: Key },
    
    // Ubicacion
    { name: "MapPin", Icon: MapPin },
    { name: "Map", Icon: Map },
    { name: "Home", Icon: Home },
    { name: "Building", Icon: Building },
    { name: "Building2", Icon: Building2 },
    { name: "Landmark", Icon: Landmark },
    { name: "School", Icon: School },
    { name: "University", Icon: University },
    
    // Trabajo y profesion
    { name: "Briefcase", Icon: Briefcase },
    { name: "BriefcaseBusiness", Icon: BriefcaseBusiness },
    { name: "Factory", Icon: Factory },
    { name: "Construction", Icon: Construction },
    { name: "Handshake", Icon: Handshake },
    { name: "Rocket", Icon: Rocket },
    { name: "Trophy", Icon: Trophy },
    
    // Educacion
    { name: "GraduationCap", Icon: GraduationCap },
    { name: "Book", Icon: Book },
    { name: "BookOpen", Icon: BookOpen },
    { name: "BookMarked", Icon: BookMarked },
    { name: "Library", Icon: Library },
    { name: "LibraryBig", Icon: LibraryBig },
    { name: "PenTool", Icon: PenTool },
    { name: "Pencil", Icon: Pencil },
    
    // Documentos
    { name: "FileText", Icon: FileText },
    { name: "FileBadge", Icon: FileBadge },
    { name: "FileCheck", Icon: FileCheck },
    { name: "FilePlus", Icon: FilePlus },
    { name: "FileSearch", Icon: FileSearch },
    { name: "Clipboard", Icon: Clipboard },
    { name: "ClipboardCheck", Icon: ClipboardCheck },
    { name: "ClipboardList", Icon: ClipboardList },
    
    // Certificaciones y logros
    { name: "Award", Icon: Award },
    { name: "BadgeCheck", Icon: BadgeCheck },
    { name: "BadgePlus", Icon: BadgePlus },
    { name: "Medal", Icon: Medal },
    { name: "Star", Icon: Star },
    { name: "Sparkles", Icon: Sparkles },
    
    // Tecnologia
    { name: "Laptop", Icon: Laptop },
    { name: "Monitor", Icon: Monitor },
    { name: "Code", Icon: Code },
    { name: "Terminal", Icon: Terminal },
    { name: "Cpu", Icon: Cpu },
    { name: "Server", Icon: Server },
    { name: "Database", Icon: Database },
    { name: "Globe", Icon: Globe },
    { name: "Link", Icon: Link },
    
    // Finanzas y salario
    { name: "Wallet", Icon: Wallet },
    { name: "CreditCard", Icon: CreditCard },
    { name: "DollarSign", Icon: DollarSign },
    { name: "Banknote", Icon: Banknote },
    { name: "CircleDollarSign", Icon: CircleDollarSign },
    { name: "Receipt", Icon: Receipt },
    { name: "Tag", Icon: Tag },
    
    // Fecha y tiempo
    { name: "Calendar", Icon: Calendar },
    { name: "Clock", Icon: Clock },
    { name: "CalendarDays", Icon: CalendarDays },
    { name: "CalendarRange", Icon: CalendarRange },
    
    // Informacion general
    { name: "Info", Icon: Info },
    { name: "HelpCircle", Icon: HelpCircle },
    { name: "Settings", Icon: Settings },
    { name: "Search", Icon: Search },
    { name: "Filter", Icon: Filter },
    { name: "ListFilter", Icon: ListFilter },
    
    // Estados y validacion
    { name: "CheckCircle2", Icon: CheckCircle2 },
    { name: "XCircle", Icon: XCircle },
    { name: "AlertCircle", Icon: AlertCircle },
    { name: "AlertTriangle", Icon: AlertTriangle },
    { name: "ThumbsUp", Icon: ThumbsUp },
    { name: "ThumbsDown", Icon: ThumbsDown },
    
    // Comunicacion
    { name: "MessageSquare", Icon: MessageSquare },
    { name: "MessagesSquare", Icon: MessagesSquare },
    { name: "MessageCircle", Icon: MessageCircle },
    { name: "PhoneCall", Icon: PhoneCall },
    { name: "PhoneIncoming", Icon: PhoneIncoming },
    { name: "PhoneOutgoing", Icon: PhoneOutgoing },
    
    // Flechas y navegacion
    { name: "ArrowRight", Icon: ArrowRight },
    { name: "ArrowUpRight", Icon: ArrowUpRight },
    { name: "ChevronRight", Icon: ChevronRight },
    { name: "ChevronDown", Icon: ChevronDown },
    
    // Carpetas y organizacion
    { name: "FolderOpen", Icon: FolderOpen },
    { name: "FolderPlus", Icon: FolderPlus },
    { name: "Layers", Icon: Layers },
    { name: "Package", Icon: Package },
    { name: "Box", Icon: Box },
    { name: "PackageCheck", Icon: PackageCheck },
    
    // Herramientas y creatividad
    { name: "Zap", Icon: Zap },
    { name: "Target", Icon: Target },
    { name: "Lightbulb", Icon: Lightbulb },
    { name: "Wand2", Icon: Wand2 },
    { name: "Palette", Icon: Palette },
    { name: "Paintbrush", Icon: Paintbrush },
    { name: "Shapes", Icon: Shapes },
    { name: "Heart", Icon: Heart },
    { name: "Shield", Icon: Shield },
    
    // Transporte
    { name: "Car", Icon: Car },
    { name: "Truck", Icon: Truck },
    { name: "Plane", Icon: Plane },
    { name: "Train", Icon: Train },
    
    // Naturaleza
    { name: "TreePine", Icon: TreePine },
    { name: "Leaf", Icon: Leaf },
    { name: "Flower2", Icon: Flower2 },
    { name: "Mountain", Icon: Mountain },
    { name: "Sun", Icon: Sun },
    { name: "Moon", Icon: Moon },
    { name: "Cloud", Icon: Cloud },
    { name: "Wind", Icon: Wind },
    
    // Salud y legal
    { name: "Stethoscope", Icon: Stethoscope },
    { name: "Scale", Icon: ScaleIcon },
    { name: "Gavel", Icon: Gavel },
    { name: "Hammer", Icon: Hammer },
    { name: "Wrench", Icon: Wrench },
    { name: "Cog", Icon: Cog },
    
    // Estadisticas
    { name: "ChartBar", Icon: ChartBar },
    { name: "ChartLine", Icon: ChartLine },
    { name: "ChartPie", Icon: ChartPie },
    { name: "TrendingUp", Icon: TrendingUp },
    { name: "Presentation", Icon: Presentation },
    
    // Multimedia
    { name: "Video", Icon: Video },
    { name: "Tv", Icon: Tv },
    
    // Simbolos
    { name: "Hash", Icon: Hash },
    { name: "Percent", Icon: Percent },
    { name: "Slash", Icon: Slash },
    { name: "SortAsc", Icon: SortAsc },
    { name: "Edit3", Icon: Edit3 },
    { name: "Pen", Icon: Pen },
    
    // Personas y equipos
    { name: "Users", Icon: Users },
    
    // Telefono
    { name: "PhoneForwarded", Icon: PhoneForwarded },
    
    // Ticket
    { name: "Ticket", Icon: Ticket },
];

// CONSTANTES - Tipos de campo disponibles para campos dinámicos
export const TIPOS = [
    // Básicos
    { value: "text", label: "Texto corto", icon: FileText },
    { value: "textarea", label: "Párrafo", icon: FileText },
    { value: "email", label: "Email", icon: Mail },
    { value: "url", label: "URL / Enlace", icon: Link },
    { value: "number", label: "Número", icon: Hash },
    { value: "tel", label: "Teléfono", icon: Phone },
    
    // Fechas y hora
    { value: "date", label: "Fecha", icon: Calendar },
    { value: "date_range", label: "Rango de fechas", icon: CalendarRange },
    { value: "time", label: "Hora", icon: Clock },
    
    // Opciones (requieren opciones)
    { value: "select", label: "Lista desplegable", icon: ChevronDown },
    { value: "radio", label: "Opción única", icon: Circle },
    { value: "checkbox_group", label: "Casillas de verificación", icon: CheckSquare },
    { value: "dropdown", label: "Dropdown con búsqueda", icon: Search },
    
    // Especiales
    { value: "toggle", label: "Sí/No (Switch)", icon: ToggleLeft },
    { value: "rating", label: "Calificación (estrellas)", icon: Star },
    { value: "scale", label: "Escala lineal (1-10)", icon: TrendingUp },
    { value: "grid", label: "Cuadrícula de opciones", icon: Grid },
    
    // Otros
    { value: "checkbox", label: "Casilla simple", icon: CheckSquare },
    { value: "file", label: "Archivo (PDF/Imagen)", icon: FilePlus },
    { value: "repeater", label: "Grupo repetible", icon: Layers },
    { value: "ubicacion", label: "Ubicación", icon: MapPin },
    { value: "salario", label: "Salario ($)", icon: DollarSign },
    { value: "carreras", label: "Carreras UniPutumayo", icon: GraduationCap },
    { value: "categorias", label: "Sectores económicos (multi)", icon: Building2 },
];
