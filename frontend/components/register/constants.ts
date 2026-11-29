export const TIPOS_DOCUMENTO = {
    CC: { label: "Cédula de Ciudadanía", maxLength: 11, pattern: /^\d+$/, alphanumeric: false },
    TI: { label: "Tarjeta de Identidad", maxLength: 11, pattern: /^\d+$/, alphanumeric: false },
    CE: { label: "Cédula de Extranjería", maxLength: 10, pattern: /^[a-zA-Z0-9]+$/, alphanumeric: true },
    PA: { label: "Pasaporte", maxLength: 20, pattern: /^[a-zA-Z0-9]+$/, alphanumeric: true },
} as const;

export const NIVELES_ESTUDIO = {
    tecnico_profesional: "Técnico Profesional",
    tecnologico: "Tecnológico",
    profesional: "Profesional",
    especialista: "Especialización",
} as const;

export const IDIOMAS_DISPONIBLES = [
    "Español", "Inglés", "Mandarín", "Hindi", "Árabe", "Portugués", "Bengalí",
    "Ruso", "Japonés", "Punjabi", "Alemán", "Javanés", "Francés", "Coreano"
];

export const NIVELES_IDIOMA = ["A1", "A2", "B1", "B2", "C1", "C2", "Nativo"];

export const LANGUAGE_LEVELS: Record<string, string[]> = {
    Español: NIVELES_IDIOMA,
    Inglés: NIVELES_IDIOMA,
    Francés: NIVELES_IDIOMA,
    Alemán: NIVELES_IDIOMA,
    Portugués: NIVELES_IDIOMA,
    "Mandarín": ["HSK1", "HSK2", "HSK3", "HSK4", "HSK5", "HSK6", "Nativo"],
    "Japonés": ["JLPT N5", "JLPT N4", "JLPT N3", "JLPT N2", "JLPT N1", "Nativo"],
    "Coreano": ["TOPIK 1", "TOPIK 2", "TOPIK 3", "TOPIK 4", "TOPIK 5", "TOPIK 6", "Nativo"],
    Hindi: NIVELES_IDIOMA,
    Árabe: NIVELES_IDIOMA,
    Bengalí: NIVELES_IDIOMA,
    Ruso: NIVELES_IDIOMA,
    Punjabi: NIVELES_IDIOMA,
    Javanés: NIVELES_IDIOMA,
};

export const HABILIDADES_SUGERIDAS = [
    "Liderazgo", "Trabajo en equipo", "Comunicación efectiva", "Resolución de problemas",
    "Pensamiento crítico", "Gestión del tiempo", "Adaptabilidad", "Creatividad",
    "Negociación", "Inteligencia emocional",
    "AutoCAD", "Civil 3D", "SAP2000", "ETABS", "Diseño estructural",
    "Supervisión de obras", "Presupuestos de obra", "BIM", "Revit",
    "Python", "JavaScript", "TypeScript", "React", "Node.js", "SQL", "MongoDB",
    "Java", "C#", ".NET", "AWS", "Azure", "Docker", "Git", "Scrum", "DevOps",
    "Gestión de proyectos", "Análisis financiero", "Marketing digital", "Excel avanzado",
    "Power BI", "Tableau", "SAP", "Gestión de talento humano", "Planeación estratégica",
    "Contabilidad financiera", "NIIF", "Auditoría", "Análisis tributario", "Siigo",
    "World Office", "Helisa", "Nómina",
    "Evaluación de impacto ambiental", "Gestión ambiental", "SIG", "ArcGIS", "QGIS",
    "Tratamiento de aguas", "Gestión de residuos", "ISO 14001",
    "Procesos agroindustriales", "Control de calidad", "HACCP", "BPM",
    "Manejo forestal", "Silvicultura", "Inventarios forestales",
    "Gestión pública", "Contratación estatal", "SECOP", "Políticas públicas",
];

export const HELP_CONTENT = {
    selection: {
        title: "¿Cómo elegir tu perfil?",
        content: "Si eres graduado de la UniPutumayo (Técnico, Tecnólogo o Profesional), elige 'Egresado'. Si representas a una organización que desea publicar ofertas laborales, elige 'Empresa'."
    },
    egresado: [
        {
            title: "Datos Personales",
            content: "Usa tu correo institucional @itp.edu.co. Si no lo tienes activo, puedes solicitar ayuda en soporte técnico. Tu número de celular es vital para que las empresas te contacten."
        },
        {
            title: "Datos Académicos",
            content: "Selecciona el nivel y título exacto que obtuviste. Si tienes múltiples títulos, registra el más reciente primero. La fecha de graduación debe coincidir con tu acta o diploma."
        },
        {
            title: "Perfil Profesional",
            content: "El resumen profesional es tu carta de presentación (máx. 230 car.). Sube una infografía o CV en PDF para resaltar visualmente tus habilidades ante los reclutadores."
        }
    ],
    empresa: {
        title: "Registro de Empresa",
        content: "El NIT debe ingresarse sin puntos ni guiones. Una vez registrado, un administrador revisará tu solicitud para activar tu cuenta y permitirte publicar vacantes."
    }
};
