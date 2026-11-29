"use client";

import { Tag, X, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CategoriaPayload, CarreraItem } from "@/lib/adminApi";
import { COLORES_PRESET, ICONS_BY_AREA, ICON_COMPONENTS } from "../iconConfig";

interface CategoriaModalProps {
    modo: "crear" | "editar";
    form: CategoriaPayload;
    guardando: boolean;
    carreras: CarreraItem[];
    onClose: () => void;
    onFormChange: (payload: Partial<CategoriaPayload>) => void;
    onGuardar: () => void;
}

export function CategoriaModal({ modo, form, guardando, carreras, onClose, onFormChange, onGuardar }: CategoriaModalProps) {
    const carrerasIdsSet = new Set(form.carreras_ids ?? []);
    return (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
                <div className="flex items-center justify-between p-6 border-b border-gray-100">
                    <h3 className="font-bold text-gray-900">
                        {modo === "crear" ? "Nueva Categoría" : "Editar Categoría"}
                    </h3>
                    <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600">
                        <X size={18} />
                    </button>
                </div>
                <div className="p-6 space-y-4">
                    <div>
                        <label htmlFor="cat-nombre" className="block text-sm font-medium text-gray-700 mb-1.5">
                            Nombre <span className="text-red-500">*</span>
                        </label>
                        <input
                            id="cat-nombre"
                            type="text"
                            value={form.nombre}
                            onChange={(e) => onFormChange({ nombre: e.target.value })}
                            className="w-full border border-gray-500 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-dark"
                            placeholder="Ej: Sistemas, Civil, Administración..."
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                            Carreras asociadas <span className="text-gray-400">(máx 5, opcional)</span>
                        </label>
                        <div className="border border-gray-500 rounded-lg max-h-[160px] overflow-y-auto p-1 space-y-0.5">
                            {carreras.length === 0 ? (
                                <p className="text-xs text-gray-400 p-2">No hay carreras disponibles</p>
                            ) : (
                                carreras.map((c) => {
                                    const selected = carrerasIdsSet.has(c.id);
                                    const atLimit = !selected && carrerasIdsSet.size >= 5;
                                    return (
                                        <button
                                            key={c.id}
                                            type="button"
                                            disabled={!selected && atLimit}
                                            onClick={() => {
                                                const current = form.carreras_ids ?? [];
                                                if (selected) {
                                                    onFormChange({ carreras_ids: current.filter(id => id !== c.id) });
                                                } else if (current.length < 5) {
                                                    onFormChange({ carreras_ids: [...current, c.id] });
                                                }
                                            }}
                                            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition flex items-center justify-between ${selected
                                                ? "bg-green-700 text-white font-medium"
                                                : atLimit
                                                    ? "text-gray-300 cursor-not-allowed"
                                                    : "text-gray-700 hover:bg-gray-100"
                                                }`}
                                        >
                                            <span className="truncate">{c.nombre}</span>
                                            {selected && <span className="text-xs font-bold ml-2 shrink-0">X</span>}
                                        </button>
                                    );
                                })
                            )}
                        </div>
                        <p className="text-[10px] text-gray-400 mt-1">
                            {(form.carreras_ids ?? []).length}/5 carreras seleccionadas
                        </p>
                    </div>
                    <div>
                        <p className="block text-sm font-medium text-gray-700 mb-2">Seleccione un Ícono Profesional</p>
                        <div className="bg-gray-50 border border-gray-500 rounded-xl p-3 max-h-[220px] overflow-y-auto space-y-4 custom-scrollbar">
                            {ICONS_BY_AREA.map((area) => (
                                <div key={area.area}>
                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">{area.area}</p>
                                    <div className="flex flex-wrap gap-2">
                                        {area.icons.map((Icon) => {
                                            const iconName = Object.keys(ICON_COMPONENTS).find(key => ICON_COMPONENTS[key] === Icon) || "";
                                            return (
                                                <button
                                                    type="button"
                                                    key={iconName}
                                                    onClick={() => onFormChange({ icono: iconName })}
                                                    className={`size-10 flex items-center justify-center rounded-lg transition-all ${form.icono === iconName
                                                        ? "bg-[#80BF1F] text-white scale-110 shadow-md ring-2 ring-offset-1 ring-[#80BF1F]"
                                                        : "bg-white border border-gray-100 hover:border-gray-300 text-gray-600"
                                                        }`}
                                                >
                                                    <Icon size={20} />
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div>
                        <p className="block text-sm font-medium text-gray-700 mb-1.5">Color</p>
                        <label htmlFor="cat-color" className="sr-only">Seleccionar color</label>
                        <div className="flex flex-wrap gap-2">
                            {COLORES_PRESET.map((c) => (
                                <button
                                    type="button"
                                    key={`color-${c}`}
                                    onClick={() => onFormChange({ color: c })}
                                    className={`size-7 rounded-full transition-transform ${form.color === c ? "ring-2 ring-offset-2 ring-gray-400 scale-110" : ""}`}
                                    style={{ backgroundColor: c }}
                                />
                            ))}
                            <input
                                id="cat-color"
                                type="color"
                                value={form.color}
                                onChange={(e) => onFormChange({ color: e.target.value })}
                                className="size-7 rounded-full border-0 cursor-pointer p-0 overflow-hidden"
                            />
                        </div>
                    </div>
                    {form.nombre && (
                        <div className="bg-gray-50 rounded-xl p-3 flex items-center gap-2.5">
                            <div
                                className="size-10 rounded-lg flex items-center justify-center text-white shadow-sm"
                                style={{ backgroundColor: form.color }}
                            >
                                {form.icono && ICON_COMPONENTS[form.icono] ? (
                                    (() => {
                                        const Icon = ICON_COMPONENTS[form.icono];
                                        return <Icon size={20} />;
                                    })()
                                ) : (
                                    <Tag size={20} />
                                )}
                            </div>
                            <span className="font-medium text-sm text-gray-900">{form.nombre}</span>
                        </div>
                    )}
                </div>
                <div className="px-6 pb-6 flex gap-3 justify-end">
                    <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg">
                        Cancelar
                    </button>
                    <Button
                        type="button"
                        onClick={onGuardar}
                        disabled={guardando || !form.nombre.trim()}
                    >
                        <Save size={14} />
                        {guardando ? "Guardando..." : "Guardar"}
                    </Button>
                </div>
            </div>
        </div>
    );
}
