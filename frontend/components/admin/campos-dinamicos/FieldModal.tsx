// IMPORTACIONES
import { X, Save, ToggleLeft, ToggleRight } from "lucide-react";
import { CampoDinamicoPayload, PasoConfigItem, SeccionConfigItem } from "@/lib/adminApi";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { UnsavedChangesModal } from "@/components/common/UnsavedChangesModal";
import { FieldBasicInfo } from "./field-modal/FieldBasicInfo";
import { FieldGeneralConfig } from "./field-modal/FieldGeneralConfig";
import { FieldPermissions } from "./field-modal/FieldPermissions";


// INTERFAZ
interface FieldModalProps {
    isOpen: boolean;
    onClose: () => void;
    editId: string | null;
    tipoForm: "graduate" | "company" | "employer_survey" | "graduate_survey" | "convocatoria";
    form: CampoDinamicoPayload;
    setForm: React.Dispatch<React.SetStateAction<CampoDinamicoPayload>>;
    guardando: boolean;
    onSave: () => Promise<void>;
    steps: number[];
    pasosConfig: PasoConfigItem[];
    secciones: SeccionConfigItem[];
    tipos?: { value: string; label: string }[];
    availableFields?: { nombre: string; etiqueta: string }[];
}

// COMPONENTE PRINCIPAL
export default function FieldModal({
    isOpen,
    onClose,
    editId,
    tipoForm,
    form,
    setForm,
    guardando,
    onSave,
    tipos,
    pasosConfig,
    secciones,
    availableFields,
}: FieldModalProps) {
    // Secciones del paso actualmente seleccionado
    const seccionesDePasoActual = secciones
        .filter(s => s.paso === form.paso)
        .map(s => s.titulo);

    const [showExitConfirm, setShowExitConfirm] = useState(false);
    const [initialEtiqueta] = useState(form.etiqueta);

    const attemptClose = () => {
        if (form.etiqueta !== initialEtiqueta) {
            setShowExitConfirm(true);
        } else {
            onClose();
        }
    };

    // Show/hide modal
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "unset";
        }
        return () => {
            document.body.style.overflow = "unset";
        };
    }, [isOpen]);

    // Escape key
    useEffect(() => {
        if (!isOpen) return;
        const handler = (e: KeyboardEvent) => {
            if (e.key === "Escape") handleClose();
        };
        document.addEventListener("keydown", handler);
        return () => document.removeEventListener("keydown", handler);
    }, [isOpen]);

    if (!isOpen) return null;

    const handleClose = () => {
        onClose();
    };

    const handleBackdropClick = () => {
        handleClose();
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            aria-labelledby="modal-title"
        >
            <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" aria-hidden="true" onClick={handleBackdropClick} />
            <div
                className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200"
                role="document"
            >
                {/* Encabezado del modal */}
                <div className="flex items-center justify-between p-6 border-b border-gray-100">
                    <div>
                        <h3 id="modal-title" className="font-bold text-gray-900">{editId ? "Editar Campo" : "Configurar Nuevo Campo"}</h3>
                        <p className="text-xs text-gray-500">Formulario: {
                            tipoForm === "graduate" ? "Egresados" : 
                            tipoForm === "company" ? "Empresas" : 
                            tipoForm === "employer_survey" ? "Encuesta Empleadores" : 
                            tipoForm === "graduate_survey" ? "Encuesta Egresados" : "Convocatorias"
                        }</p>
                    </div>
                    <button 
                        type="button"
                        onClick={onClose} 
                        className="text-gray-400 hover:text-gray-600 transition-colors p-1"
                        aria-label="Cerrar modal"
                    >
                        <X size={20} />
                    </button>
                </div>
                {/* Contenedor de información del campo */}
                <div className="p-6 overflow-y-auto space-y-8 custom-scrollbar">
                    <FieldBasicInfo 
                        form={form} 
                        setForm={setForm} 
                        editId={editId} 
                        pasosConfig={pasosConfig}
                        seccionesDelPaso={seccionesDePasoActual}
                        tipoForm={tipoForm}
                    />
                    
                    <FieldGeneralConfig
                        form={form}
                        setForm={setForm}
                        tipos={tipos || []}
                    />
                    
                    <FieldPermissions
                        form={form}
                        setForm={setForm}
                    />

                    {/* Toggle is_active */}
                    <div className="flex items-center justify-between bg-gray-50 rounded-xl p-3 border border-gray-100">
                        <div>
                            <p className="text-xs font-bold text-gray-700">Estado del campo</p>
                            <p className="text-[10px] text-gray-400 mt-0.5">
                                {form.is_active !== false
                                    ? "Visible y disponible en el formulario"
                                    : "Oculto — no se renderiza en el formulario"}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setForm(f => ({ ...f, is_active: f.is_active !== false ? false : true }))}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                                form.is_active !== false
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : "bg-gray-200 text-gray-500 border border-gray-200"
                            }`}
                        >
                            {form.is_active !== false ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
                            {form.is_active !== false ? "Activo" : "Inactivo"}
                        </button>
                    </div>
                </div>
                {/* Botones de guardar y cancelar */}
                <div className="p-6 bg-gray-50 border-t border-gray-100 flex gap-3 justify-end mt-auto">
                    <button 
                        type="button" 
                        onClick={onClose} 
                        className="px-5 py-2.5 text-sm text-gray-600 font-medium hover:text-gray-800 transition"
                    >
                        Cancelar
                    </button>
                    <Button
                        type="button"
                        onClick={onSave}
                        disabled={guardando || !form.nombre.trim() || !form.etiqueta.trim()}
                    >
                        <Save size={16} />
                        {guardando ? "Guardando..." : editId ? "Actualizar Campo" : "Guardar Campo"}
                    </Button>
</div>
                </div>

                <UnsavedChangesModal
                    isOpen={showExitConfirm}
                    onConfirm={handleClose}
                    onCancel={() => setShowExitConfirm(false)}
                />
        </div>
    );
}
