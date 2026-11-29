"use client";

import { useMemo } from "react";
import DynamicFieldRenderer from "@/components/register/DynamicFieldRenderer";
import { ConvocatoriaValidator } from "@/lib/convocatoria.validators";
import type { CampoDinamicoItem } from "@/lib/adminApi";

interface DynamicFieldsStepProps {
    campos: CampoDinamicoItem[];
    currentStep: number;
    dynamicValues: Record<string, unknown>;
    onValueChange: (name: string, value: unknown) => void;
    errors: Record<string, string>;
    touched: Record<string, boolean>;
}

export default function DynamicFieldsStep(props: DynamicFieldsStepProps) {
    const camposDelPaso = useMemo(
        () => props.campos.filter((c) => c.paso === props.currentStep),
        [props.campos, props.currentStep]
    );

    return (
        <DynamicFieldRenderer
            fields={camposDelPaso}
            values={props.dynamicValues as Record<string, unknown>}
            onChange={props.onValueChange}
            errors={props.errors}
            showLabels={true}
        />
    );
}
