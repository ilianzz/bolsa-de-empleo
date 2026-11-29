import { AlertTriangle, CheckCircle2 } from "lucide-react";

interface FieldLabelProps {
    id?: string;
    etiqueta: string;
    isRequired: boolean;
    isVerified: boolean;
    isReadOnly: boolean;
    hasError: boolean;
    icon: React.ReactNode;
    colors: Record<string, any>;
    compact: boolean;
}

export const FieldLabel = ({
    id,
    etiqueta,
    isRequired,
    isVerified,
    isReadOnly,
    hasError,
    icon,
    colors,
    compact
}: FieldLabelProps) => (
    <label 
        htmlFor={id} 
        className={`flex items-center gap-2 ${compact ? 'text-xs' : 'text-sm'} font-semibold transition-colors group ${
            hasError ? 'text-red-600' : 'text-gray-700'
        }`}
    >
        <span 
            className="transition-colors duration-200"
            style={{ color: isReadOnly ? colors.gray[500] : hasError ? colors.error : colors.primary }}
        >
            {icon}
        </span>
        
        <span className="flex-1">
            {etiqueta}
        </span>
        
        <div className="flex items-center gap-1">
            {isRequired && (
                <span className="text-red-500 font-bold text-xs">*</span>
            )}
            
            {isVerified && (
                <CheckCircle2 
                    size={16} 
                    className="text-green-500 animate-in zoom-in-50" 
                />
            )}
            
            {hasError && !isVerified && (
                <span className="flex items-center gap-1 px-2 py-0.5 bg-red-100 rounded-full">
                    <AlertTriangle 
                        size={14} 
                        className="text-red-500" 
                    />
                    <span className="text-[10px] font-bold text-red-600 uppercase">Error</span>
                </span>
            )}
            
        </div>
    </label>
);
