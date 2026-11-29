// IMPORTACIONES
import { CheckCircle2 } from "lucide-react";

// INTERFAZ
export const PasswordCriterion = ({ 
    met, 
    text 
}: { 
    met: boolean; 
    text: string; 
}) => (
    <div className={`flex items-center gap-2 text-xs transition-all duration-300 ${
        met ? 'text-green-600' : 'text-gray-500'
    }`}>
        <div className={`size-4 rounded-full flex items-center justify-center transition-all duration-300 ${
            met ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'
        }`}>
            {met ? <CheckCircle2 size={10} /> : <div className="w-1.5 h-1.5 bg-current rounded-full" />}
        </div>
        <span className={`transition-all duration-300 ${met ? 'font-medium' : ''}`}>
            {text}
        </span>
    </div>
);
