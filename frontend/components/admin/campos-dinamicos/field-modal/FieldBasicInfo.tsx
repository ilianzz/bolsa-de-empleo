// IMPORTACIONES
import { CampoDinamicoPayload, PasoConfigItem } from "@/lib/adminApi";

// INTERFAZ
interface FieldBasicInfoProps {
    form: CampoDinamicoPayload;
    setForm: React.Dispatch<React.SetStateAction<CampoDinamicoPayload>>;
    editId: string | null;
    pasosConfig: PasoConfigItem[];
    seccionesDelPaso: string[]; // secciones ya filtradas por paso actual
    tipoForm: string;
}

// CAMPOS EXISTENTES EN DB (EGRESADOS)
const CAMPOS_SISTEMA_EGRESADO = [
    { value: "nombre", label: "Nombres (Campo Base)" },
    { value: "apellido", label: "Apellidos (Campo Base)" },
    { value: "tipo_documento", label: "Tipo de Documento (Campo Base)" },
    { value: "numero_documento", label: "Número de Documento (Campo Base)" },
    { value: "email", label: "Correo Electrónico (Campo Base)" },
    { value: "celular", label: "Teléfono Celular (Campo Base)" },
    { value: "ciudad", label: "Ciudad de Residencia" },
    { value: "departamento", label: "Departamento de Residencia" },

    { value: "linkedin", label: "URL LinkedIn" },
    { value: "titulo_itp", label: "Título Obtenido (UniPutumayo)" },
    { value: "fecha_graduacion", label: "Fecha de Graduación" },
    { value: "año_egreso", label: "Año de Egreso" },
    { value: "sede", label: "Sede UniPutumayo" },
    { value: "resumen_profesional", label: "Resumen Ejecutivo / Profesional" },
    { value: "carreras", label: "Programas Académicos (Multi-selector)" },
];

const toSnakeCase = (str: string): string =>
    str
        .toLowerCase()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")  // remove accents
        .replace(/[^a-z0-9\s-]/g, "")  // remove special chars
        .replace(/[\s-]+/g, "_")       // spaces/hyphens → underscores
        .replace(/^_|_$/g, "");        // trim trailing underscores

// COMPONENTE PRINCIPAL
export function FieldBasicInfo({ form, setForm, editId, pasosConfig, seccionesDelPaso, tipoForm }: FieldBasicInfoProps) {
    const handlePasoChange = (newPaso: number) => {
        setForm(f => ({ ...f, paso: newPaso, seccion: "" }));
    };

    const handleEtiquetaChange = (etiqueta: string) => {
        if (!editId) {
            // Auto-generate nombre from etiqueta in snake_case
            setForm(f => ({ ...f, etiqueta, nombre: toSnakeCase(etiqueta) }));
        } else {
            setForm(f => ({ ...f, etiqueta }));
        }
    };

    const isGraduateForm = tipoForm === "graduate";

    return (
        <div className="space-y-4">
            {/* Encabezado */}
            <h4 className="text-xs font-bold text-brand-dark uppercase tracking-wider border-b border-gray-100 pb-2">
                1. Información Básica
            </h4>
            {/* Grid de campos */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label htmlFor="field-etiqueta" className="block text-xs font-bold text-gray-700 mb-1.5">
                        Etiqueta (Visible para el usuario)
                    </label>
                    <input
                        id="field-etiqueta"
                        type="text"
                        value={form.etiqueta}
                        onChange={(e) => handleEtiquetaChange(e.target.value)}
                        className="w-full border border-gray-500 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-dark"
                        placeholder="Ej: Año de Grado"
                    />
                </div>
                {/* Campo nombre interno — auto-generado desde etiqueta */}
                <div className="flex flex-col gap-1.5">
                    <label htmlFor="field-nombre" className="block text-xs font-bold text-gray-700">
                        Nombre Interno <span className="text-gray-400 font-normal">(auto-generado)</span>
                    </label>
                    <div className="relative">
                        <input
                            id="field-nombre"
                            type="text"
                            value={form.nombre}
                            readOnly
                            className="w-full border border-gray-500 rounded-lg px-3 py-2 text-sm font-mono bg-gray-50 text-gray-500 cursor-not-allowed"
                            title="Se genera automáticamente desde la etiqueta en formato snake_case"
                        />
                        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
                            snake_case
                        </span>
                    </div>
                    <p className="text-[10px] text-gray-400 mt-0.5 italic">
                        Se genera automáticamente desde la etiqueta. No editable.
                    </p>
                </div>
            </div>

            {/* Selector de Paso */}
            {pasosConfig.length > 0 && (
                <div>
                    <label htmlFor="field-paso" className="block text-xs font-bold text-gray-700 mb-1.5 flex justify-between">
                        <span>Paso del Formulario</span>
                        <span className="text-brand-dark font-normal">Actual: Paso {form.paso}</span>
                    </label>
                    <select
                        id="field-paso"
                        value={form.paso}
                        onChange={(e) => handlePasoChange(Number(e.target.value))}
                        className="w-full border border-brand-dark/30 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-dark bg-white font-medium"
                    >
                        {pasosConfig.map(p => (
                            <option key={p.id} value={p.paso}>
                                Paso {p.paso} — {p.titulo || "Sin título"}
                            </option>
                        ))}
                    </select>
                    <p className="text-[10px] text-gray-400 mt-1 italic">
                        Las secciones disponibles se actualizarán según el paso seleccionado.
                    </p>
                </div>
            )}

            {/* Campo sección — filtrada por el paso seleccionado */}
            <div>
                <label htmlFor="field-seccion" className="block text-xs font-bold text-gray-700 mb-1.5 flex justify-between">
                    <span>Sección (Agrupador en Hoja de Vida)</span>
                    <span className="text-blue-500 font-normal">Opcional</span>
                </label>
                <select
                    id="field-seccion"
                    value={form.seccion || ""}
                    onChange={(e) => setForm((f) => ({ ...f, seccion: e.target.value }))}
                    className="w-full border border-gray-500 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-dark bg-white"
                >
                    <option value="">-- Sin sección (Campo suelto) --</option>
                    {seccionesDelPaso.map(s => (
                        <option key={s} value={s}>{s}</option>
                    ))}
                </select>
                <p className="text-[10px] text-gray-400 mt-1 italic">
                    {seccionesDelPaso.length === 0 
                        ? "Este paso aún no tiene secciones. Créalas desde el paso correspondiente."
                        : "Selecciona una sección para agrupar este campo en el formulario."
                    }
                </p>
            </div>
            
            <div>
                <label htmlFor="field-placeholder" className="block text-xs font-bold text-gray-700 mb-1.5">
                    Placeholder (Texto de ayuda en el campo)
                </label>
                <input
                    id="field-placeholder"
                    type="text"
                    value={form.placeholder}
                    onChange={(e) => setForm((f) => ({ ...f, placeholder: e.target.value }))}
                    className="w-full border border-gray-500 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-dark"
                    placeholder="Ej: Escribe tu año de graduación..."
                />
            </div>
        </div>
    );
}
