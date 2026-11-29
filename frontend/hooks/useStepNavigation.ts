import { useCallback, useState } from "react";

type StepConfig = {
    totalSteps: number;
    onStepChange?: (step: number) => void;
    onValidateStep?: () => boolean;
};

export function useStepNavigation(config: StepConfig) {
    const [currentStep, setCurrentStep] = useState(1);

    const canGoNext = useCallback((): boolean => {
        return !config.onValidateStep || config.onValidateStep();
    }, [config]);

    const goToStep = useCallback(
        (step: number) => {
            if (step >= 1 && step <= config.totalSteps && canGoNext()) {
                setCurrentStep(step);
                config.onStepChange?.(step);
            }
        },
        [config, canGoNext]
    );

    const nextStep = useCallback(() => {
        goToStep(currentStep + 1);
    }, [currentStep, goToStep]);

    const prevStep = useCallback(() => {
        goToStep(currentStep - 1);
    }, [currentStep, goToStep]);

    const isFirstStep = currentStep === 1;
    const isLastStep = currentStep === config.totalSteps;

    return {
        currentStep,
        nextStep,
        prevStep,
        goToStep,
        isFirstStep,
        isLastStep,
        canGoNext,
        totalSteps: config.totalSteps,
    };
}
