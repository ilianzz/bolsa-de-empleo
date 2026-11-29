import { CheckCircle2, Loader2 } from "lucide-react";
import { ModalShell } from "@/components/ui/modal";

interface AprobarModalProps {
    sol: { id: string; tipo: "egresado" | "empresa"; nombre_completo: string; email: string };
    procesando: boolean;
    emailOverride: string;
    onEmailChange: (email: string) => void;
    onConfirm: () => void;
    onClose: () => void;
}

export default function AprobarModal({ sol, procesando, emailOverride, onEmailChange, onConfirm, onClose }: AprobarModalProps) {
    return (
        <ModalShell
            open={true}
            onClose={onClose}
            title={"Aprobar Solicitud " + (sol.tipo === "empresa" ? "de Empresa" : "de Egresado")}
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
                        disabled={procesando || (sol.tipo === "egresado" && !emailOverride.trim())}
                        className="px-4 py-2 text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-colors shadow-lg shadow-emerald-600/20 flex items-center gap-2 disabled:opacity-50"
                    >
                        {procesando ? <><Loader2 size={16} className="animate-spin" /> Procesando...</> : "Confirmar y Aprobar"}
                    </button>
                </div>
            }
        >
            <div className="size-12 rounded-full bg-emerald-100 flex items-center justify-center mb-4 text-emerald-600">
                <CheckCircle2 size={24} />
            </div>
            <p className="text-sm text-gray-600 mb-4">
                Estás a punto de aprobar el registro de <strong>{sol.nombre_completo}</strong>.
                {sol.tipo === "egresado"
                    ? " Esto creará su cuenta de usuario y le enviará sus credenciales."
                    : " Esto activará su cuenta y podrán acceder al sistema."}
            </p>

            {sol.tipo === "egresado" && (
                <div className="space-y-4">
                    <div>
                        <label htmlFor="aprobar-email" className="block text-xs font-bold text-gray-700 mb-1">Correo para enviar credenciales</label>
                        <input
                            id="aprobar-email"
                            type="email"
                            value={emailOverride}
                            onChange={e => onEmailChange(e.target.value)}
                            className="w-full border-2 border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                        />
                        <p className="text-[10px] text-gray-500 mt-1">Puedes modificarlo si el correo proporcionado es incorrecto.</p>
                    </div>
                </div>
            )}
        </ModalShell>
    );
}
