"use client";

import type { RegisterFormData } from "../types";

export type BusquedaEstado = "idle" | "buscando" | "encontrado" | "no_encontrado" | "error";
export type SolicitudEstado = "idle" | "enviando" | "enviado" | "error" | "cuenta_activa";

export interface Step1State {
    busquedaTipo: string;
    busquedaNumero: string;
    busquedaEstado: BusquedaEstado;
    solicitudEstado: SolicitudEstado;
    solicitudMensaje: string;
    mostrarFormRegistro: boolean;
    registroFormData: Record<string, unknown>;
    registroFormErrors: Record<string, string>;
    otpEnviado: boolean;
    otpCargando: boolean;
    otpCodigo: string;
    otpError: string;
}

export type Step1Action =
    | { type: "SET_BUSQUEDA_TIPO"; payload: string }
    | { type: "SET_BUSQUEDA_NUMERO"; payload: string }
    | { type: "UPDATE_REGISTRO_FORM_DATA"; payload: { name: string; value: unknown } }
    | { type: "REMOVE_REGISTRO_FORM_ERROR"; payload: string }
    | { type: "SET_SOLICITUD_ESTADO"; payload: SolicitudEstado }
    | { type: "SET_SOLICITUD_MENSAJE"; payload: string }
    | { type: "SET_BUSQUEDA_ESTADO"; payload: BusquedaEstado }
    | { type: "SET_OTP_CODIGO"; payload: string }
    | { type: "SET_OTP_CARGANDO"; payload: boolean }
    | { type: "SET_OTP_ERROR"; payload: string }
    | { type: "SET_OTP_ENVIADO"; payload: boolean }
    | { type: "SET_REGISTRO_FORM_ERRORS"; payload: Record<string, string> }
    | { type: "SET_MOSTRAR_FORM_REGISTRO"; payload: boolean };

export function getInitialState(formData: RegisterFormData): Step1State {
    return {
        busquedaTipo: formData.tipoDocumento || "CC",
        busquedaNumero: formData.numeroDocumento || "",
        busquedaEstado: "idle",
        solicitudEstado: "idle",
        solicitudMensaje: "",
        mostrarFormRegistro: false,
        registroFormData: {},
        registroFormErrors: {},
        otpEnviado: false,
        otpCargando: false,
        otpCodigo: "",
        otpError: "",
    };
}

export function reducer(state: Step1State, action: Step1Action): Step1State {
    switch (action.type) {
        case "SET_BUSQUEDA_TIPO":
            return { ...state, busquedaTipo: action.payload };
        case "SET_BUSQUEDA_NUMERO":
            return { ...state, busquedaNumero: action.payload };
        case "UPDATE_REGISTRO_FORM_DATA":
            return {
                ...state,
                registroFormData: { ...state.registroFormData, [action.payload.name]: action.payload.value },
            };
        case "REMOVE_REGISTRO_FORM_ERROR": {
            const { [action.payload]: _, ...rest } = state.registroFormErrors;
            return { ...state, registroFormErrors: rest };
        }
        case "SET_SOLICITUD_ESTADO":
            return { ...state, solicitudEstado: action.payload };
        case "SET_SOLICITUD_MENSAJE":
            return { ...state, solicitudMensaje: action.payload };
        case "SET_BUSQUEDA_ESTADO":
            return { ...state, busquedaEstado: action.payload };
        case "SET_OTP_CODIGO":
            return { ...state, otpCodigo: action.payload };
        case "SET_OTP_CARGANDO":
            return { ...state, otpCargando: action.payload };
        case "SET_OTP_ERROR":
            return { ...state, otpError: action.payload };
        case "SET_OTP_ENVIADO":
            return { ...state, otpEnviado: action.payload };
        case "SET_REGISTRO_FORM_ERRORS":
            return { ...state, registroFormErrors: action.payload };
        case "SET_MOSTRAR_FORM_REGISTRO":
            return { ...state, mostrarFormRegistro: action.payload };
        default:
            return state;
    }
}
