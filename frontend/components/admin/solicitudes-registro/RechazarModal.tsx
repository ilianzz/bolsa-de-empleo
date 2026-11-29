import { XCircle, Loader2 } from "lucide-react";
import { ModalShell } from "@/components/ui/modal";

interface RechazarModalProps {
    sol: { id: string; tipo: "egresado" | "empresa"; nombre_completo: string };
    procesando: boolean;
    motivo: string;
    onMotivoChange: (motivo: string) => void;
    onConfirm: () => void;
    onClose: () => void;
}

export default function RechazarModal({ sol, procesando, motivo, onMotivoChange, onConfirm, onClose }: RechazarModalProps) {
    return (
        <ModalShell
            open={true}
            onClose={onClose}
            title={"Rechazar Solicitud " + (sol.tipo === "empresa" ? "de Empresa" : "de Egresado")}
            maxWidth="md"
            footer={
                <div className="flex gap-3 justify-end w-full">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 text-sm font-bold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
                        disabled={procesando}
                    >
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={procesando || !motivo.trim()}
                        className="px-4 py-2 text-sm font-bold bg-red-600 hover:bg-red-700 text-white rounded-xl transition-colors shadow-lg shadow-red-600/20 flex items-center gap-2 disabled:opacity-50"
                    >
                        {procesando ? <><Loader2 size={16} className="animate-spin" /> Rechazando...</> : "Confirmar Rechazo"}
                    </button>
                </div>
            }
        >
            <div className="size-12 rounded-full bg-red-100 flex items-center justify-center mb-4 text-red-600">
                <XCircle size={24} />
            </div>
            <p className="text-sm text-gray-600 mb-4">
                Ingresa el motivo del rechazo para <strong>{sol.nombre_completo}</strong>.
                Se le enviará un correo notificando esta decisión.
            </p>

            <div className="space-y-4">
                <div>
                    <label htmlFor="rechazar-motivo" className="block text-xs font-bold text-gray-700 mb-1">Motivo del rechazo <span className="text-red-500">*</span></label>
                    <textarea
                        id="rechazar-motivo"
                        value={motivo}
                        onChange={e => onMotivoChange(e.target.value)}
                        className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-red-500 transition-colors min-h-[6.25rem] resize-none"
                        placeholder={sol.tipo === "empresa"
                            ? "Ej: La información proporcionada no coincide con los registros..."
                            : "Ej: El documento no corresponde a nuestros registros históricos de egresados..."
                        }
                    />
                </div>
            </div>
        </ModalShell>
    );
}
