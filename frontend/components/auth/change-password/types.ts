// IMPORTACIONES
export type Step = "validate" | "change" | "success";

// INTERFAZ
export interface PasswordCriteria {
    minLength: boolean;
    hasLower: boolean;
    hasUpper: boolean;
    hasNumber: boolean;
    hasSpecial: boolean;
    different: boolean;
}


