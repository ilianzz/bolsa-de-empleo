import React from "react";
import { CheckCircle2 } from "lucide-react";
import { PasoConfigItem } from "@/lib/adminApi";

interface StepIndicatorProps {
    currentStep: number;
    totalSteps?: number;
    pasosConfig?: PasoConfigItem[];
}

const DEFAULT_PASOS_CONFIG: PasoConfigItem[] = [];

export default function StepIndicator({ currentStep, totalSteps = 3, pasosConfig = DEFAULT_PASOS_CONFIG }: StepIndicatorProps) {
    const steps = Array.from({ length: totalSteps }, (_, i) => i + 1);
    const progressPercentage = totalSteps <= 1
        ? 100
        : Math.round(((currentStep - 1) / (totalSteps - 1 || 1)) * 100);

    const getStepLabel = (step: number) => {
        const config = pasosConfig.find(p => p.paso === step);
        return config?.titulo || `Paso ${step}`;
    };

    return (
        <div className="w-full max-w-3xl mx-auto mb-12">
            {/* Minimalist Progress Info */}
            <div className="flex items-center justify-between mb-4 px-1">
                <span className="text-[11px] font-bold text-brand-dark uppercase tracking-widest opacity-40">
                    Etapa {currentStep} de {totalSteps}
                </span>
                <span className="text-[11px] font-black text-brand-dark uppercase tracking-widest">
                    {progressPercentage}% Completado
                </span>
            </div>

            {/* Ultra-thin Progress Bar */}
            <div className="relative h-1 w-full bg-gray-100 rounded-full overflow-hidden mb-8">
                <div 
                    className="absolute top-0 left-0 h-full bg-brand-dark transition-all duration-1000 ease-in-out"
                    style={{ width: `${progressPercentage}%` }}
                />
            </div>

            {/* Minimal Step Nodes */}
            <div className="flex justify-between items-start">
                {steps.map((step) => {
                    const isCompleted = currentStep > step;
                    const isActive = currentStep === step;

                    return (
                        <div key={step} className="flex flex-col items-center flex-1 group">
                            <div className={`
                                transition-all duration-500 flex items-center justify-center
                                ${isActive ? "opacity-100" : "opacity-30 group-hover:opacity-60"}
                            `}>
                                <div className={`
                                    size-2 rounded-full transition-all duration-500
                                    ${isCompleted || isActive ? "bg-brand-dark scale-125 shadow-[0_0_8px_rgba(0,59,45,0.3)]" : "bg-gray-300"}
                                `} />
                            </div>
                            
                            <span className={`
                                mt-3 text-[10px] font-bold uppercase tracking-tighter transition-all duration-500 text-center px-1
                                ${isActive ? "text-brand-dark opacity-100 translate-y-0" : "text-gray-400 opacity-60 translate-y-1"}
                            `}>
                                {getStepLabel(step)}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
