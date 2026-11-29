// IMPORTACIONES
import { CampoDinamicoPayload } from "@/lib/adminApi";

// INTERFAZ
interface FieldPermissionsProps {
    form: CampoDinamicoPayload;
    setForm: React.Dispatch<React.SetStateAction<CampoDinamicoPayload>>;
}

// COMPONENTE PRINCIPAL
export function FieldPermissions({ form, setForm }: FieldPermissionsProps) {
    return (
        <div className="space-y-4">
            {/* Encabezado */}
            <h4 className="text-xs font-bold text-brand-dark uppercase tracking-wider border-b border-gray-100 pb-2">
                3. Validaciones y Permisos
            </h4>
            {/* Checkbox obligatorio */}
            <div className="space-y-3">
                <label className="flex items-start gap-4 cursor-pointer p-4 bg-gray-50 rounded-xl border border-gray-500 hover:border-gray-300 hover:shadow-sm transition-all group">
                    <input
                        type="checkbox"
                        checked={form.obligatorio}
                        onChange={(e) => setForm((f) => ({ ...f, obligatorio: e.target.checked }))}
                        className="mt-1 size-4 rounded border-gray-500 text-brand-dark focus:ring-brand-dark"
                    />
                    <div className="flex-1">
                        <p className="text-sm font-bold text-gray-900 leading-none group-hover:text-brand-dark transition-colors">Campo Obligatorio</p>
                        <p className="text-xs text-gray-500 mt-1">El usuario deberá completar este campo obligatoriamente para poder guardar el formulario.</p>
                    </div>
                </label>
                {/* Checkbox editable por el usuario */}
                <label className="flex items-start gap-4 cursor-pointer p-4 bg-amber-50/50 rounded-xl border border-amber-200 hover:border-amber-300 hover:shadow-sm transition-all group">
                    <input
                        type="checkbox"
                        checked={form.editable_por_usuario !== false}
                        onChange={(e) => setForm((f) => ({ ...f, editable_por_usuario: e.target.checked }))}
                        className="mt-1 size-4 rounded border-amber-300 text-[#F5A623] focus:ring-[#F5A623]"
                    />
                    <div className="flex-1">
                        <p className="text-sm font-bold text-gray-900 leading-none group-hover:text-[#F5A623] transition-colors">Editable por el usuario</p>
                        <p className="text-xs text-gray-500 mt-1">Si lo desmarcas, el egresado verá el campo pero solo como lectura. Útil para datos de solo validación.</p>
                    </div>
                </label>
                {/* Checkbox requiere verificación */}
                {(form.tipo === "email" || form.tipo === "tel") && (
                    <label className="flex items-start gap-4 cursor-pointer p-4 bg-blue-50/50 rounded-xl border border-blue-200 hover:border-blue-300 hover:shadow-sm transition-all group">
                        <input
                            type="checkbox"
                            checked={form.requiere_verificacion === true}
                            onChange={(e) => setForm((f) => ({ ...f, requiere_verificacion: e.target.checked }))}
                            className="mt-1 size-4 rounded border-blue-300 text-blue-600 focus:ring-blue-600"
                        />
                        <div className="flex-1">
                            <p className="text-sm font-bold text-gray-900 leading-none group-hover:text-blue-600 transition-colors">
                                {form.tipo === "email" ? "Requiere verificación (Email OTP)" : "Requiere verificación (SMS OTP)"}
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
                                Obligará al usuario a ingresar un código OTP enviado a su {form.tipo === "email" ? "correo electrónico" : "número telefónico"} para validar su propiedad.
                            </p>
                        </div>
                    </label>
                )}
            </div>
        </div>
    );
}
