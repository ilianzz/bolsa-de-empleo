export interface IdiomaItem {
    idioma: string;
    nivel: string;
}

export interface RegisterFormData {
    // Step 1: Personal Data
    nombres: string;
    apellidos: string;
    email: string;
    tipoDocumento: string;
    numeroDocumento: string;
    celular: string;
    carreraPrincipal?: string;
    // Step 2: Academic Data
    nivelEstudio: string;
    tituloObtenido: string;
    institucionGraduacion: string;
    fechaGraduacion: string;
    experienciaAnios: string;
    experienciaMeses: string;
    usarAnios: boolean;
    usarMeses: boolean;
    // Step 3: Professional Data
    resumenProfesional: string;
    idiomas: IdiomaItem[];
    habilidades: string[];
    infografia: File | null;
    aceptaTratamientoDatos: boolean;
    aceptaTerminosCondiciones: boolean;
    datosAdicionales: Record<string, unknown>;
}

export interface EmpresaFormData {
    email: string;
    razon_social: string;
    nit: string;
    sector: string;
    nombre_contacto: string;
    cargo_contacto: string;
    telefono: string;
    datosAdicionales: Record<string, unknown>;
}
