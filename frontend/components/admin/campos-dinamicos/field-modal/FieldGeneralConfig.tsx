import { useState } from "react";
import { Settings2, Plus, X } from "lucide-react";
import { CampoDinamicoPayload } from "@/lib/adminApi";
import { OptionsEditor } from "./OptionsEditor";

// INTERFAZ
interface FieldGeneralConfigProps {
    form: CampoDinamicoPayload;
    setForm: React.Dispatch<React.SetStateAction<CampoDinamicoPayload>>;
    tipos: { value: string; label: string }[];
}

// COMPONENTE PRINCIPAL
export function FieldGeneralConfig({ form, setForm, tipos }: FieldGeneralConfigProps) {
    const [mostrarSubcampos, setMostrarSubcampos] = useState<{ [key: string]: boolean }>({});

    // COMPONENTE PRINCIPAL
    return (
        <div className="space-y-4">
            {/* Encabezado */}
            <h4 className="text-xs font-bold text-brand-dark uppercase tracking-wider border-b border-gray-100 pb-2">
                2. Configuración General
            </h4>
            <div>
                <label htmlFor="field-tipo" className="block text-xs font-bold text-gray-700 mb-1.5">
                    Tipo de Campo
                </label>
                <select
                    id="field-tipo"
                    value={form.tipo}
                    onChange={(e) => setForm((f) => ({ ...f, tipo: e.target.value }))}
                    className="w-full border border-gray-500 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-dark"
                >
                    {tipos.map((t) => (
                        <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                </select>
            </div>
            {/* Dimensiones del grid */}
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 space-y-4">
                <div className="flex items-center gap-2 mb-1">
                    <Settings2 size={14} className="text-brand-dark" />
                    <span className="text-[10px] font-bold text-brand-dark uppercase tracking-wider">Dimensiones del Grid (Diseño)</span>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                        <label htmlFor="field-ancho" className="block text-[10px] font-bold text-gray-500 mb-1.5 flex justify-between">
                            <span>ANCHO (COLUMNAS)</span>
                            <span className="text-brand-dark">{form.ancho} / 12</span>
                        </label>
                        <input
                            id="field-ancho"
                            type="range"
                            min={1}
                            max={12}
                            step={1}
                            value={form.ancho}
                            onChange={(e) => setForm((f) => ({ ...f, ancho: parseInt(e.target.value) || 12 }))}
                            className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-brand-dark"
                        />
                        <div className="flex justify-between text-[8px] text-gray-400 mt-1 font-bold">
                            <span>MIN</span>
                            <span>MED</span>
                            <span>MAX</span>
                        </div>
                    </div>
                    {/* Campo alto */}
                    <div>
                        <label htmlFor="field-alto" className="block text-[10px] font-bold text-gray-500 mb-1.5 flex justify-between">
                            <span>ALTO (FILAS)</span>
                            <span className="text-brand-dark">{form.alto || 1}</span>
                        </label>
                        <input
                            id="field-alto"
                            type="range"
                            min={1}
                            max={6}
                            step={1}
                            value={form.alto || 1}
                            onChange={(e) => setForm((f) => ({ ...f, alto: parseInt(e.target.value) || 1 }))}
                            className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-brand-dark"
                        />
                        <div className="flex justify-between text-[8px] text-gray-400 mt-1 font-bold">
                            <span>1 FILA</span>
                            <span>6 FILAS</span>
                        </div>
                    </div>
                </div>
                
                <div className="mt-2 p-3 bg-white rounded-lg border border-gray-200 flex items-center justify-center min-h-[60px]">
                    <div
                        className="bg-brand-dark/10 border-2 border-brand-dark rounded-md flex items-center justify-center text-[10px] font-bold text-brand-dark text-center p-1 overflow-hidden"
                        style={{
                            width: `${(form.ancho / 12) * 100}%`,
                            height: `${(form.alto || 1) * 30}px`,
                            maxWidth: '100%'
                        }}
                    >
                        Previsualización Espacial
                    </div>
                </div>
            </div>

            {/* OptionsEditor: maneja select/radio/checkbox_group/dropdown */}
            <OptionsEditor form={form} setForm={setForm} />

            {/* BUILDER DE SUB-CAMPOS (REPEATER) */}
            {form.tipo === "repeater" && (
                <div className="space-y-4 bg-indigo-50/50 p-4 rounded-xl border border-indigo-100 mt-4">
                    <div className="flex items-center justify-between">
                        <p className="block text-xs font-bold text-indigo-800 uppercase tracking-wider">
                            Subcampos del Grupo
                        </p>
                        <button
                            type="button"
                            onClick={() => {
                                const sub = form.sub_campos || [];
                                setForm(f => ({
                                    ...f,
                                    sub_campos: [...sub, { nombre: `subcampo_${sub.length + 1}`, etiqueta: "Nuevo Subcampo", tipo: "text", opciones: [], obligatorio: false, ancho: 12 }]
                                }));
                            }}
                            className="flex items-center gap-1 text-xs bg-indigo-600 text-white px-2 py-1 rounded hover:bg-indigo-700"
                        >
                            <Plus size={14} /> Añadir Subcampo
                        </button>
                    </div>
                    {/* Subcampos del grupo */}
                    <div className="space-y-3">
                        {(!form.sub_campos || form.sub_campos.length === 0) && (
                            <p className="text-sm text-gray-500 italic text-center py-4 bg-white rounded-lg border border-dashed border-gray-500">
                                Añade subcampos para conformar este grupo repetible.<br />Ej: "Institución", "Título", "Año"
                            </p>
                        )}
                        {form.sub_campos?.map((sub, idx) => (
                            <div key={sub.id || sub.nombre || `sub-${idx}`} className="bg-white p-3 rounded-lg border border-indigo-100 shadow-sm flex flex-col gap-3 relative">
                                <button
                                    type="button"
                                    onClick={() => {
                                        const newSubs = [...(form.sub_campos || [])];
                                        newSubs.splice(idx, 1);
                                        setForm(f => ({ ...f, sub_campos: newSubs }));
                                    }}
                                    className="absolute top-2 right-2 text-gray-400 hover:text-red-500"
                                    aria-label="Eliminar subcampo"
                                >
                                    <X size={16} />
                                </button>
                                {/* Campos del subcampo */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pr-6">
                                    <div>
                                        <label htmlFor={`sub-${idx}-etiqueta`} className="text-[10px] font-bold text-gray-500 uppercase">Etiqueta</label>
                                        <input
                                            id={`sub-${idx}-etiqueta`}
                                            type="text"
                                            value={sub.etiqueta}
                                            onChange={(e) => {
                                                const newSubs = [...(form.sub_campos || [])];
                                                newSubs[idx].etiqueta = e.target.value;
                                                if (newSubs[idx].nombre.startsWith('subcampo_')) {
                                                    newSubs[idx].nombre = e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '_');
                                                }
                                                setForm(f => ({ ...f, sub_campos: newSubs }));
                                            }}
                                            className="w-full text-sm border-b border-gray-500 focus:border-indigo-500 focus:outline-none py-1"
                                            placeholder="Ej: Año de Grado"
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor={`sub-${idx}-nombre`} className="text-[10px] font-bold text-gray-500 uppercase">Nombre Interno</label>
                                        <input
                                            id={`sub-${idx}-nombre`}
                                            type="text"
                                            value={sub.nombre}
                                            onChange={(e) => {
                                                const newSubs = [...(form.sub_campos || [])];
                                                newSubs[idx].nombre = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '');
                                                setForm(f => ({ ...f, sub_campos: newSubs }));
                                            }}
                                            className="w-full text-sm border-b border-gray-500 focus:border-indigo-500 focus:outline-none py-1 font-mono text-indigo-700"
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor={`sub-${idx}-tipo`} className="text-[10px] font-bold text-gray-500 uppercase">Tipo</label>
                                        <select
                                            id={`sub-${idx}-tipo`}
                                            value={sub.tipo}
                                            onChange={(e) => {
                                                const newSubs = [...(form.sub_campos || [])];
                                                newSubs[idx].tipo = e.target.value;
                                                setForm(f => ({ ...f, sub_campos: newSubs }));
                                            }}
                                            className="w-full text-sm border-b border-gray-500 focus:border-indigo-500 focus:outline-none py-1 bg-white"
                                        >
                                            {tipos.filter(t => t.value !== 'repeater').map(t => (
                                                <option key={t.value} value={t.value}>{t.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="flex items-center gap-4 mt-2">
                                        <label htmlFor={`sub-${idx}-oblig`} className="flex items-center gap-1.5 text-xs text-gray-700 cursor-pointer">
                                            <input
                                                id={`sub-${idx}-oblig`}
                                                type="checkbox"
                                                checked={sub.obligatorio}
                                                onChange={(e) => {
                                                    const newSubs = [...(form.sub_campos || [])];
                                                    newSubs[idx].obligatorio = e.target.checked;
                                                    setForm(f => ({ ...f, sub_campos: newSubs }));
                                                }}
                                                className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                            />
                                            Obligatorio
                                        </label>
                                    </div>
                                </div>
                                {/* Opciones de select */}
                                {sub.tipo === 'select' && (
                                    <div className="mt-2">
                                        <label htmlFor={`sub-${idx}-opciones`} className="text-[10px] font-bold text-gray-500 uppercase">Opciones (separadas por coma)</label>
                                        <input
                                            id={`sub-${idx}-opciones`}
                                            type="text"
                                            value={sub.opciones?.join(', ') || ""}
                                            onChange={(e) => {
                                                const newSubs = [...(form.sub_campos || [])];
                                                newSubs[idx].opciones = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
                                                setForm(f => ({ ...f, sub_campos: newSubs }));
                                            }}
                                            className="w-full text-sm border-b border-gray-500 focus:border-indigo-500 focus:outline-none py-1"
                                            placeholder="Opción 1, Opción 2, Opción 3"
                                        />
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
