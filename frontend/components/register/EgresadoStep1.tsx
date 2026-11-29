"use client";

import React, { useReducer } from "react";
import type { RegisterFormData } from "./types";
import { egresadoPublicApi, publicRegistroApi, verificacionApi } from "@/lib/adminApi";
import { extractErrorMessage } from "@/lib/api";
import RegisterHelpBox from "./RegisterHelpBox";
import { Mail } from "lucide-react";
import { reducer, getInitialState } from "./step1/state";
import StatusModals from "./step1/StatusModals";
import BusquedaSection from "./step1/BusquedaSection";
import EncontradoSection from "./step1/EncontradoSection";
import NoEncontradoSection from "./step1/NoEncontradoSection";

interface EgresadoStep1Props {
    formData: RegisterFormData;
    errors: Record<string, string>;
    onFormDataChange?: (updates: Partial<RegisterFormData>) => void;
    camposVerificados: Record<string, boolean>;
    onVerificado: (campo: string, verificado: boolean) => void;
    onRegistroExitoso?: () => void;
}

export default function EgresadoStep1({
    formData,
    onFormDataChange,
    camposVerificados,
    onVerificado,
    onRegistroExitoso,
}: EgresadoStep1Props) {

    const [state, dispatch] = useReducer(reducer, getInitialState(formData));

    const {
        busquedaTipo,
        busquedaNumero,
        busquedaEstado,
        solicitudEstado,
        solicitudMensaje,
        mostrarFormRegistro,
        registroFormData,
        registroFormErrors,
        otpEnviado,
        otpCargando,
        otpCodigo,
        otpError,
    } = state;

    const handleRegistroChange = (name: string, value: unknown) => {
        dispatch({ type: "UPDATE_REGISTRO_FORM_DATA", payload: { name, value } });
        if (registroFormErrors[name]) {
            dispatch({ type: "REMOVE_REGISTRO_FORM_ERROR", payload: name });
        }
    };

    const handleSolicitarRegistroBasico = async () => {
        const nombre = ((registroFormData["nombres"] ?? "") as string).trim();
        const apellido = ((registroFormData["apellidos"] ?? "") as string).trim();
        const email = ((registroFormData["email"] ?? "") as string).trim();
        const celular = ((registroFormData["celular"] ?? "") as string).trim();

        const errs: Record<string, string> = {};
        if (!nombre) errs.nombres = "Nombres" + " " + "Requerido";
        if (!apellido) errs.apellidos = "Apellidos" + " " + "Requerido";
        if (!email) errs.email = "Correo Electrónico" + " " + "Requerido";

        if (Object.keys(errs).length > 0) {
            dispatch({ type: "SET_REGISTRO_FORM_ERRORS", payload: errs });
            return;
        }

        dispatch({ type: "SET_SOLICITUD_ESTADO", payload: "enviando" });
        try {
            await publicRegistroApi.solicitar({
                tipo_documento: busquedaTipo,
                numero_documento: busquedaNumero.trim(),
                nombre,
                apellido,
                email,
                celular: celular || undefined,
            });

            onRegistroExitoso?.();
            return;
        } catch (error) {
            if ((error as any).response?.status === 409) {
                dispatch({ type: "SET_SOLICITUD_ESTADO", payload: "cuenta_activa" });
            } else {
                dispatch({ type: "SET_SOLICITUD_ESTADO", payload: "error" });
                dispatch({
                    type: "SET_SOLICITUD_MENSAJE",
                    payload: extractErrorMessage(error) || "Ocurri\u00f3 un error al enviar la solicitud."
                });
            }
        }
    };

    const handleBuscar = async () => {
        if (!busquedaTipo || !busquedaNumero.trim()) return;
        dispatch({ type: "SET_BUSQUEDA_ESTADO", payload: "buscando" });
        try {
            const result = await egresadoPublicApi.buscarPorDocumento(busquedaTipo, busquedaNumero.trim());
            if (result.encontrado && result.datos) {
                dispatch({ type: "SET_BUSQUEDA_ESTADO", payload: "encontrado" });
                const d = result.datos as any;
                onFormDataChange?.({
                    tipoDocumento: busquedaTipo,
                    numeroDocumento: busquedaNumero.trim(),
                    nombres: d.nombre || "",
                    apellidos: d.apellido || "",
                    celular: d.celular || "",
                    email: d.email || "",
                    carreraPrincipal: d.programa_academico || (d.carreras_itp?.[0]?.nombre_carrera) || "",
                });
            } else {
                dispatch({ type: "SET_BUSQUEDA_ESTADO", payload: "no_encontrado" });
                onFormDataChange?.({ tipoDocumento: busquedaTipo, numeroDocumento: busquedaNumero.trim() });
            }
        } catch (error) {
            if ((error as any).response?.status === 409) {
                dispatch({ type: "SET_BUSQUEDA_ESTADO", payload: "idle" });
                dispatch({ type: "SET_SOLICITUD_ESTADO", payload: "cuenta_activa" });
            } else {
                dispatch({ type: "SET_BUSQUEDA_ESTADO", payload: "error" });
            }
        }
    };

    const handleEnviarOTP = async () => {
        if (!formData.email) return;
        dispatch({ type: "SET_OTP_CARGANDO", payload: true });
        dispatch({ type: "SET_OTP_ERROR", payload: "" });
        try {
            await verificacionApi.solicitarCodigo({
                campo_nombre: "email",
                campo_etiqueta: "Correo Institucional",
                campo_tipo: "email",
                valor: formData.email,
                nombre_usuario: formData.nombres,
            });
            dispatch({ type: "SET_OTP_ENVIADO", payload: true });
        } catch (err) {
            dispatch({ type: "SET_OTP_ERROR", payload: extractErrorMessage(err) || "Error al enviar el c\u00f3digo." });
        } finally {
            dispatch({ type: "SET_OTP_CARGANDO", payload: false });
        }
    };

    const handleConfirmarOTP = async () => {
        if (otpCodigo.length < 6) return;
        dispatch({ type: "SET_OTP_CARGANDO", payload: true });
        dispatch({ type: "SET_OTP_ERROR", payload: "" });
        try {
            await verificacionApi.confirmarCodigo({ campo_nombre: "email", valor: formData.email, codigo: otpCodigo });
            onVerificado("email", true);
        } catch (err) {
            dispatch({ type: "SET_OTP_ERROR", payload: extractErrorMessage(err) || "C\u00f3digo incorrecto o expirado." });
        } finally {
            dispatch({ type: "SET_OTP_CARGANDO", payload: false });
        }
    };

    const handleSolicitarAcceso = async () => {
        dispatch({ type: "SET_SOLICITUD_ESTADO", payload: "enviando" });
        try {
            await publicRegistroApi.solicitar({
                tipo_documento: busquedaTipo,
                numero_documento: busquedaNumero.trim(),
                nombre: formData.nombres,
                apellido: formData.apellidos,
                email: formData.email,
                celular: formData.celular,
            });
            onRegistroExitoso?.();
            return;
        } catch (error) {
            if ((error as any).response?.status === 409) {
                dispatch({ type: "SET_SOLICITUD_ESTADO", payload: "cuenta_activa" });
            } else {
                dispatch({ type: "SET_SOLICITUD_ESTADO", payload: "error" });
                dispatch({
                    type: "SET_SOLICITUD_MENSAJE",
                    payload: extractErrorMessage(error) || "Ocurri\u00f3 un error al enviar la solicitud."
                });
            }
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <StatusModals solicitudEstado={solicitudEstado} dispatch={dispatch} />

            <BusquedaSection
                busquedaTipo={busquedaTipo}
                busquedaNumero={busquedaNumero}
                busquedaEstado={busquedaEstado}
                dispatch={dispatch}
                onBuscar={handleBuscar}
            />

            {busquedaEstado === "encontrado" && (
                <EncontradoSection
                    formData={formData}
                    onFormDataChange={onFormDataChange}
                    camposVerificados={camposVerificados}
                    otpEnviado={otpEnviado}
                    otpCargando={otpCargando}
                    otpCodigo={otpCodigo}
                    otpError={otpError}
                    solicitudEstado={solicitudEstado}
                    solicitudMensaje={solicitudMensaje}
                    dispatch={dispatch}
                    onEnviarOTP={handleEnviarOTP}
                    onConfirmarOTP={handleConfirmarOTP}
                    onSolicitarAcceso={handleSolicitarAcceso}
                />
            )}

            {busquedaEstado === "no_encontrado" && (
                <NoEncontradoSection
                    mostrarFormRegistro={mostrarFormRegistro}
                    registroFormData={registroFormData}
                    registroFormErrors={registroFormErrors}
                    solicitudEstado={solicitudEstado}
                    solicitudMensaje={solicitudMensaje}
                    dispatch={dispatch}
                    onRegistroChange={handleRegistroChange}
                    onSolicitarRegistroBasico={handleSolicitarRegistroBasico}
                />
            )}

            <RegisterHelpBox
                icon={Mail}
                title={"Soporte Institucional"}
                content={"Si tienes problemas con la verificación del documento, escribe a soporte@uniputumayo.edu.co"}
            />
        </div>
    );
}
