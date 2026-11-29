import { Hash, X, Lock } from "lucide-react";

interface SubField {
    nombre: string;
    etiqueta: string;
    tipo: string;
    ancho?: number;
    obligatorio?: boolean;
    opciones?: string[];
    placeholder?: string;
}

interface RepeaterFieldProps {
    nombre: string;
    etiqueta: string;
    valor: any[];
    subCampos: SubField[];
    isReadOnly: boolean;
    onChange: (name: string, value: unknown[]) => void;
    getIcon: (nombre: string, tipo?: string) => React.ReactNode;
    colors: Record<string, any>;
}

export const RepeaterField = ({
    nombre,
    etiqueta,
    valor,
    subCampos,
    isReadOnly,
    onChange,
    getIcon,
    colors
}: RepeaterFieldProps) => {
    const items = Array.isArray(valor) ? valor : [];

    const addItem = () => {
        onChange(nombre, [...items, {}]);
    };

    const removeItem = (index: number) => {
        const newArray = [...items];
        newArray.splice(index, 1);
        onChange(nombre, newArray);
    };

    const updateItem = (index: number, fieldName: string, value: string) => {
        const newArray = [...items];
        newArray[index] = { ...newArray[index], [fieldName]: value };
        onChange(nombre, newArray);
    };

    return (
        <div className="space-y-4">
            {items.map((item, itemIndex) => (
                <div 
                    key={item.id || `repeater-item-${itemIndex}`} 
                    className="relative p-4 rounded-xl border-2 shadow-sm transition-all duration-300 hover:shadow-md"
                    style={{ 
                        borderColor: colors.primary + '20',
                        backgroundColor: colors.light 
                    }}
                >
                    <div 
                        className="absolute -top-3 left-4 px-3 py-1 rounded-full text-xs font-bold border-2 flex items-center gap-2"
                        style={{ 
                            backgroundColor: colors.primary,
                            borderColor: colors.primary,
                            color: 'white'
                        }}
                    >
                        <Hash size={10} />
                        Entrada {itemIndex + 1}
                    </div>

                    {!isReadOnly && (
                        <button
                            type="button"
                            onClick={() => removeItem(itemIndex)}
                            className="absolute top-2 right-2 text-gray-400 hover:text-red-500 hover:bg-red-50 p-2 rounded-lg transition-all duration-200 hover:scale-110"
                        >
                            <X size={16} />
                        </button>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 mt-4">
                        {subCampos.map((subField) => {
                            const subValue = item?.[subField.nombre] || "";

                            return (
                                <div
                                    key={subField.nombre}
                                    style={{ gridColumn: `span ${Math.min(subField.ancho || 12, 12)} / span ${Math.min(subField.ancho || 12, 12)}` }}
                                >
                                    <label 
                                        className="block text-xs font-semibold mb-2 flex items-center gap-2"
                                        style={{ color: colors.primary }}
                                    >
                                        {getIcon(subField.nombre, subField.tipo)}
                                        {subField.etiqueta}
                                        {subField.obligatorio && <span className="text-red-500">*</span>}
                                    </label>

                                    {subField.tipo === "select" ? (
                                        <div className="relative">
                                            <select
                                                value={String(subValue || "")}
                                                onChange={(e) => !isReadOnly && updateItem(itemIndex, subField.nombre, e.target.value)}
                                                disabled={isReadOnly}
                                                className={`w-full border-2 border-white bg-white hover:border-blue-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 rounded-lg px-3 py-2 text-sm transition-all shadow-sm pr-10 ${
                                                    isReadOnly ? 'cursor-not-allowed opacity-50' : ''
                                                }`}
                                            >
                                                <option value="">
                                                    {subField.placeholder || "Seleccionar..."}
                                                </option>
                                                {subField.opciones?.map(opt => (
                                                    <option key={opt} value={opt}>{opt}</option>
                                                ))}
                                            </select>
                                            {isReadOnly && (
                                                <Lock size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                                            )}
                                        </div>
                                    ) : (
                                        <div className="relative">
                                            <input
                                                type={subField.tipo === 'number' ? 'number' : subField.tipo === 'date' ? 'date' : 'text'}
                                                value={String(subValue || "")}
                                                onChange={(e) => !isReadOnly && updateItem(itemIndex, subField.nombre, e.target.value)}
                                                placeholder={subField.placeholder || ""}
                                                readOnly={isReadOnly}
                                                disabled={isReadOnly}
                                                className={`w-full border-2 border-white bg-white hover:border-blue-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 rounded-lg px-3 py-2 text-sm transition-all shadow-sm pr-10 ${
                                                    isReadOnly ? 'cursor-not-allowed opacity-50' : ''
                                                }`}
                                            />
                                            {isReadOnly && (
                                                <Lock size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            ))}

            {!isReadOnly && (
                <button
                    type="button"
                    onClick={addItem}
                    className="w-full flex items-center justify-center gap-3 py-4 border-2 border-dashed rounded-xl font-semibold text-sm transition-all duration-300 hover:shadow-md"
                    style={{ 
                        borderColor: colors.secondary,
                        color: colors.secondary,
                        backgroundColor: colors.secondary + '10'
                    }}
                >
                    <span className="size-5 rounded-full flex items-center justify-center bg-current text-white text-xs">+</span>
                    Agregar {etiqueta}
                </button>
            )}
        </div>
    );
};
