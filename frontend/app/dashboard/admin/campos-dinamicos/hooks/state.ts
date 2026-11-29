// IMPORTACIONES
import { CampoDinamicoItem, CampoDinamicoPayload, PasoConfigItem, PasoConfigPayload, SeccionConfigItem, SeccionConfigPayload } from "@/lib/adminApi";

// INTERFACES Y TIPOS DE ESTADO
export type State = {
    tipoForm: "graduate" | "company" | "employer_survey" | "graduate_survey" | "convocatoria";
    campos: CampoDinamicoItem[];
    loading: boolean;
    modal: boolean;
    form: CampoDinamicoPayload;
    editId: string | null;
    guardando: boolean;
    reordenando: boolean;
    elimConfirm: string | null;
    pasosConfig: PasoConfigItem[];
    pasoModal: boolean;
    pasoEditId: string | null;
    pasoForm: PasoConfigPayload;
    guardandoPaso: boolean;
    secciones: SeccionConfigItem[];
    seccionModal: boolean;
    seccionEditId: string | null;
    seccionForm: SeccionConfigPayload;
    guardandoSeccion: boolean;
};

// Definición de acciones para el reducer
export type Action =
    | { type: "SET_TIPO_FORM"; payload: "graduate" | "company" | "employer_survey" | "graduate_survey" | "convocatoria" }
    | { type: "FETCH_START" }
    | { type: "FETCH_SUCCESS"; payload: { campos: CampoDinamicoItem[], pasosConfig: PasoConfigItem[], secciones: SeccionConfigItem[] } }
    | { type: "SET_FORM"; payload: React.SetStateAction<CampoDinamicoPayload> }
    | { type: "SET_PASO_FORM"; payload: React.SetStateAction<PasoConfigPayload> }
    | { type: "SET_SECCION_FORM"; payload: React.SetStateAction<SeccionConfigPayload> }
    | { type: "SET_LOADING"; payload: boolean }
    | { type: "SET_MODAL"; payload: boolean }
    | { type: "SET_EDIT_ID"; payload: string | null }
    | { type: "SET_GUARDANDO"; payload: boolean }
    | { type: "SET_REORDENANDO"; payload: boolean }
    | { type: "SET_ELIM_CONFIRM"; payload: string | null }
    | { type: "SET_PASO_MODAL"; payload: boolean }
    | { type: "SET_PASO_EDIT_ID"; payload: string | null }
    | { type: "SET_GUARDANDO_PASO"; payload: boolean }
    | { type: "SET_SECCION_MODAL"; payload: boolean }
    | { type: "SET_SECCION_EDIT_ID"; payload: string | null }
    | { type: "SET_GUARDANDO_SECCION"; payload: boolean }
    | { type: "UPDATE_CAMPO_LOCAL"; id: string; data: Partial<CampoDinamicoItem> }
    | { type: "SET_CAMPOS"; payload: CampoDinamicoItem[] };

// ESTADO INICIAL
export const initialState: State = {
    tipoForm: "graduate",
    campos: [],
    loading: true,
    modal: false,
    form: {
        tipo_formulario: "graduate",
        nombre: "",
        etiqueta: "",
        tipo: "text",
        obligatorio: false,
        orden: 1,
        ancho: 12,
        alto: 1,
        paso: 1,
        editable_por_usuario: true,
        requiere_verificacion: false,
        placeholder: "",
        seccion: "",
        opciones: [],
    },
    editId: null,
    guardando: false,
    reordenando: false,
    elimConfirm: null,
    pasosConfig: [],
    pasoModal: false,
    pasoEditId: null,
    pasoForm: {
        paso: 1,
        tipo_formulario: "graduate",
        titulo: "",
        descripcion: "",
    },
    guardandoPaso: false,
    secciones: [],
    seccionModal: false,
    seccionEditId: null,
    seccionForm: {
        tipo_formulario: "graduate",
        titulo: "",
        paso: 1,
        orden: 1,
    },
    guardandoSeccion: false,
};

// REDUCER
export function reducer(state: State, action: Action): State {
    switch (action.type) {
        case "SET_TIPO_FORM": return { ...state, tipoForm: action.payload };
        case "FETCH_START": return { ...state, loading: true };
        case "FETCH_SUCCESS": return { ...state, ...action.payload, loading: false };
        case "SET_FORM":
            return {
                ...state,
                form: typeof action.payload === 'function' ? (action.payload as (prev: CampoDinamicoPayload) => CampoDinamicoPayload)(state.form) : action.payload
            };
        case "SET_PASO_FORM":
            return {
                ...state,
                pasoForm: typeof action.payload === 'function' ? (action.payload as (prev: PasoConfigPayload) => PasoConfigPayload)(state.pasoForm) : action.payload
            };
        case "SET_SECCION_FORM":
            return {
                ...state,
                seccionForm: typeof action.payload === 'function' ? (action.payload as (prev: SeccionConfigPayload) => SeccionConfigPayload)(state.seccionForm) : action.payload
            };
        case "SET_LOADING": return { ...state, loading: action.payload };
        case "SET_MODAL": return { ...state, modal: action.payload };
        case "SET_EDIT_ID": return { ...state, editId: action.payload };
        case "SET_GUARDANDO": return { ...state, guardando: action.payload };
        case "SET_REORDENANDO": return { ...state, reordenando: action.payload };
        case "SET_ELIM_CONFIRM": return { ...state, elimConfirm: action.payload };
        case "SET_PASO_MODAL": return { ...state, pasoModal: action.payload };
        case "SET_PASO_EDIT_ID": return { ...state, pasoEditId: action.payload };
        case "SET_GUARDANDO_PASO": return { ...state, guardandoPaso: action.payload };
        case "SET_SECCION_MODAL": return { ...state, seccionModal: action.payload };
        case "SET_SECCION_EDIT_ID": return { ...state, seccionEditId: action.payload };
        case "SET_GUARDANDO_SECCION": return { ...state, guardandoSeccion: action.payload };
        case "UPDATE_CAMPO_LOCAL":
            return {
                ...state,
                campos: state.campos.map(c => c.id === action.id ? { ...c, ...action.data } : c)
            };
        case "SET_CAMPOS": return { ...state, campos: action.payload };
        default: return state;
    }
}
