type ValidationRule = {
    min?: number;
    max?: number;
    required?: boolean;
    pattern?: RegExp;
};

type FieldErrors = Record<string, string>;

export class ConvocatoriaValidator {
    private static readonly messages = {
        REQUIRED: "Este campo es obligatorio",
        MIN_LENGTH: "Debe tener al menos {{count}} caracteres",
        MIN_VALUE: "Debe ser al menos {{count}}",
        INVALID_FORMAT: "Formato inválido",
    };

    static validateField(
        value: unknown,
        fieldName: string,
        rules: ValidationRule
    ): string | undefined {
        // Validación de requerido
        if (rules.required && this.isEmpty(value)) {
            return this.messages.REQUIRED;
        }

        if (this.isEmpty(value)) return undefined;

        const stringValue = String(value);

        // Validación de longitud mínima
        if (rules.min && stringValue.length < rules.min) {
            return this.messages.MIN_LENGTH.replace("{{count}}", String(rules.min));
        }

        // Validación de máximo
        if (rules.max && stringValue.length > rules.max) {
            return `Máximo {{count}} caracteres`.replace("{{count}}", String(rules.max));
        }

        // Validación de patrón
        if (rules.pattern && !rules.pattern.test(stringValue)) {
            return this.messages.INVALID_FORMAT;
        }

        return undefined;
    }

    static validateStep(
        data: Record<string, unknown>,
        rules: Record<string, ValidationRule>
    ): FieldErrors {
        const errors: FieldErrors = {};

        Object.entries(rules).forEach(([fieldName, rule]) => {
            const error = this.validateField(data[fieldName], fieldName, rule);
            if (error) {
                errors[fieldName] = error;
            }
        });

        return errors;
    }

    static validateDynamicField(
        campo: Record<string, any>,
        value: unknown
    ): string | undefined {
        if (campo.obligatorio && this.isEmpty(value)) {
            return this.messages.REQUIRED;
        }

        if (!this.isEmpty(value) && campo.tipo === "email") {
            const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailPattern.test(String(value))) {
                return this.messages.INVALID_FORMAT;
            }
        }

        return undefined;
    }

    static validateFechaCierre(fecha: string): string | null {
        if (!fecha) return null;
        const fechaCierre = new Date(fecha);
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);
        fechaCierre.setHours(0, 0, 0, 0);
        if (fechaCierre < hoy) {
            return "La fecha de cierre debe ser igual o posterior a la fecha actual";
        }
        return null;
    }

    private static isEmpty(value: unknown): boolean {
        return (
            value === null ||
            value === undefined ||
            (typeof value === "string" && value.trim() === "") ||
            (Array.isArray(value) && value.length === 0)
        );
    }
}
