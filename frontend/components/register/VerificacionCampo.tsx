"use client";

import React, { useEffect, useRef, useReducer } from "react";
import { OtpInput } from "./OtpInput";
import { 
    Mail, Phone, Send, CheckCircle2, XCircle, Loader2, RefreshCw, 
    Shield, AlertCircle, Clock, Lock, Eye, Sparkles
} from "lucide-react";
import { verificacionApi } from "@/lib/adminApi";
import { extractErrorMessage } from "@/lib/api";

interface VerificacionCampoProps {
    campoNombre: string;
    campoEtiqueta: string;
    campoTipo: "email" | "tel";
    valor: string;
    nombreUsuario?: string;
    onVerificado?: (campo: string, valor: string) => void;
    verificadoExterno?: boolean;
    compact?: boolean;
    theme?: "default" | "modern" | "minimal";
}

type EstadoVerificacion = "pendiente" | "enviando" | "esperando_otp" | "confirmando" | "verificado" | "error";

const RESEND_COOLDOWN = 60;

const COLORS = {
    primary: '#18668F',
    secondary: '#F5A51D',
    accent: '#80BF1F',
    dark: 'var(--brand-dark)',
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
} as const;

const initialState = {
    estado: "pendiente" as EstadoVerificacion,
    otp: "",
    error: "",
    cooldown: 0,
    valorVerificado: "",
    showOtpHint: false
};

type Action = 
    | { type: 'SET_ESTADO'; payload: EstadoVerificacion }
    | { type: 'SET_OTP'; payload: string }
    | { type: 'SET_ERROR'; payload: string }
    | { type: 'SET_COOLDOWN'; payload: number }
    | { type: 'TICK_COOLDOWN' }
    | { type: 'VERIFICADO_SUCCESS'; valor: string }
    | { type: 'SHOW_HINT'; payload: boolean }
    | { type: 'RESET'; verificadoExterno?: boolean; valor?: string };

function reducer(state: typeof initialState, action: Action): typeof initialState {
    switch (action.type) {
        case 'SET_ESTADO': return { ...state, estado: action.payload };
        case 'SET_OTP': return { ...state, otp: action.payload };
        case 'SET_ERROR': return { ...state, error: action.payload };
        case 'SET_COOLDOWN': return { ...state, cooldown: action.payload };
        case 'TICK_COOLDOWN': return { ...state, cooldown: Math.max(state.cooldown - 1, 0) };
        case 'VERIFICADO_SUCCESS': return { 
            ...state, 
            estado: "verificado", 
            valorVerificado: action.valor,
            showOtpHint: false,
            error: "" 
        };
        case 'SHOW_HINT': return { ...state, showOtpHint: action.payload };
        case 'RESET': return { 
            ...initialState, 
            estado: action.verificadoExterno ? "verificado" : "pendiente",
            valorVerificado: action.verificadoExterno ? (action.valor || "") : "" 
        };
        default: return state;
    }
}

export default function VerificacionCampo({
    campoNombre,
    campoEtiqueta,
    campoTipo,
    valor,
    nombreUsuario = "Usuario",
    onVerificado,
    verificadoExterno = false,
    compact = false,
}: VerificacionCampoProps) {
    const [state, dispatch] = useReducer(reducer, {
        ...initialState,
        estado: verificadoExterno ? "verificado" : "pendiente",
        valorVerificado: verificadoExterno ? valor : ""
    });
    
    const { estado, otp, error, cooldown, valorVerificado, showOtpHint } = state;
    const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

    useEffect(() => {
        if (estado === "verificado" && valor !== valorVerificado) {
            dispatch({ type: 'RESET' });
        }
    }, [valor, estado, valorVerificado]);

    useEffect(() => {
        if (verificadoExterno && estado !== "verificado") {
            dispatch({ type: 'RESET', verificadoExterno: true, valor });
        }
    }, [verificadoExterno, valor, estado]);

    useEffect(() => {
        return () => {
            if (cooldownRef.current) clearInterval(cooldownRef.current);
        };
    }, []);

    const iniciarCooldown = () => {
        dispatch({ type: 'SET_COOLDOWN', payload: RESEND_COOLDOWN });
        if (cooldownRef.current) clearInterval(cooldownRef.current);
        cooldownRef.current = setInterval(() => {
            dispatch({ type: 'TICK_COOLDOWN' });
        }, 1000);
    };

    const handleSolicitarOTP = async () => {
        if (!valor.trim()) {
            dispatch({ type: 'SET_ERROR', payload: `Ingresa un ${campoEtiqueta.toLowerCase()} válido antes de verificar.` });
            return;
        }

        if (campoTipo === "email") {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(valor)) {
                dispatch({ type: 'SET_ERROR', payload: "Formato de email inválido." });
                return;
            }
        } else if (campoTipo === "tel") {
            const phoneRegex = /^\+?[\d\s\-\(\)]{7,15}$/;
            if (!phoneRegex.test(valor.replace(/\s/g, ''))) {
                dispatch({ type: 'SET_ERROR', payload: "Formato de teléfono inválido." });
                return;
            }
        }

        dispatch({ type: 'SET_ESTADO', payload: "enviando" });
        dispatch({ type: 'SET_ERROR', payload: "" });
        dispatch({ type: 'SHOW_HINT', payload: false });
        
        try {
            await verificacionApi.solicitarCodigo({
                campo_nombre: campoNombre,
                campo_etiqueta: campoEtiqueta,
                campo_tipo: campoTipo,
                valor,
                nombre_usuario: nombreUsuario,
            });
            dispatch({ type: 'SET_ESTADO', payload: "esperando_otp" });
            dispatch({ type: 'SET_OTP', payload: "" });
            iniciarCooldown();
            dispatch({ type: 'SHOW_HINT', payload: true });
            setTimeout(() => otpRefs.current[0]?.focus(), 100);
        } catch (err: unknown) {
            dispatch({ type: 'SET_ERROR', payload: extractErrorMessage(err) || "No se pudo enviar el código." });
            dispatch({ type: 'SET_ESTADO', payload: "pendiente" });
        }
    };

    const handleConfirmarOTP = async () => {
        if (otp.length !== 6) {
            dispatch({ type: 'SET_ERROR', payload: "El código debe tener 6 dígitos." });
            return;
        }
        dispatch({ type: 'SET_ESTADO', payload: "confirmando" });
        dispatch({ type: 'SET_ERROR', payload: "" });
        try {
            const result = await verificacionApi.confirmarCodigo({
                campo_nombre: campoNombre,
                valor,
                codigo: otp,
            });
            if (result.verificado) {
                dispatch({ type: 'VERIFICADO_SUCCESS', valor });
                onVerificado?.(campoNombre, valor);
            }
        } catch (err: unknown) {
            dispatch({ type: 'SET_ERROR', payload: extractErrorMessage(err) || "Código incorrecto." });
            dispatch({ type: 'SET_ESTADO', payload: "esperando_otp" });
            dispatch({ type: 'SET_OTP', payload: "" });
            otpRefs.current[0]?.focus();
        }
    };

    const handleReenviar = () => { if (cooldown === 0) handleSolicitarOTP(); };

    const handleOtpChange = (index: number, value: string) => {
        const val = value.replace(/\D/g, "");
        const arr = otp.split("");
        arr[index] = val;
        const newOtp = arr.join("").slice(0, 6);
        dispatch({ type: 'SET_OTP', payload: newOtp });
        if (val && index < 5) otpRefs.current[index + 1]?.focus();
        if (newOtp.length === 6) setTimeout(() => handleConfirmarOTP(), 100);
    };

    const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
        if (e.key === "Backspace" && !otp[index] && index > 0) otpRefs.current[index - 1]?.focus();
        if (e.key === "Enter" && otp.length === 6) handleConfirmarOTP();
        if (e.key === "ArrowLeft" && index > 0) otpRefs.current[index - 1]?.focus();
        if (e.key === "ArrowRight" && index < 5) otpRefs.current[index + 1]?.focus();
    };

    const Icon = campoTipo === "email" ? Mail : Phone;

    const censurarValor = (valor: string): string => {
        if (campoTipo === "email") {
            const [local, domain] = valor.split("@");
            if (local && domain) {
                const cL = local.slice(0, 2) + "*".repeat(Math.max(local.length - 4, 1)) + local.slice(-2);
                return `${cL}@${domain}`;
            }
        } else if (campoTipo === "tel") {
            return valor.slice(0, 3) + "*".repeat(Math.max(valor.length - 6, 2)) + valor.slice(-3);
        }
        return valor;
    };

    if (estado === "verificado") {
        return (
            <div className={`mt-3 relative p-4 bg-green-50 border border-green-100 rounded-xl overflow-hidden`}>
                <div className="relative flex items-center gap-3">
                    <div className="shrink-0 size-8 rounded-full flex items-center justify-center bg-green-500">
                        <CheckCircle2 size={18} className="text-white" />
                    </div>
                    <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                            <Shield size={14} className="text-green-600" />
                            <span className="text-sm font-bold text-green-700">{campoEtiqueta} verificado</span>
                        </div>
                        <p className="text-xs text-gray-600">{censurarValor(valorVerificado)}</p>
                    </div>
                    <button type="button" onClick={() => dispatch({ type: 'RESET' })} className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-green-100 text-green-700">Cambiar</button>
                </div>
            </div>
        );
    }

    if (estado === "esperando_otp" || estado === "confirmando") {
        return (
            <div className={`mt-3 space-y-4 p-4 bg-blue-50 border border-blue-200 rounded-xl`}>
                <div className="flex items-start gap-3">
                    <div className="shrink-0 size-8 rounded-full flex items-center justify-center bg-blue-600">
                        <Icon size={16} className="text-white" />
                    </div>
                    <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-800 mb-1">Código enviado</p>
                        <p className="text-xs text-gray-600">{censurarValor(valor)}</p>
                        {showOtpHint && <div className="mt-2 text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2">Expira en 10 min</div>}
                    </div>
                </div>
                <div className="space-y-3">
                    <p className="text-xs font-semibold text-gray-700">Código de verificación:</p>
                    <OtpInput otp={otp} onOtpChange={handleOtpChange} onOtpKeyDown={handleOtpKeyDown} otpRefs={otpRefs} isConfirming={estado === "confirmando"} />
                </div>
                <div className="flex gap-3">
                    <button type="button" onClick={handleConfirmarOTP} disabled={otp.length !== 6 || estado === "confirmando"} className="flex-1 py-3 px-4 bg-blue-600 text-white font-bold text-sm rounded-xl disabled:opacity-50">
                        {estado === "confirmando" ? "Verificando..." : "Confirmar código"}
                    </button>
                    <button type="button" onClick={handleReenviar} disabled={cooldown > 0} className="px-4 py-3 bg-blue-100 text-blue-700 text-sm font-semibold rounded-xl disabled:opacity-50">
                        {cooldown > 0 ? `${cooldown}s` : "Reenviar"}
                    </button>
                </div>
                {error && <p className="text-xs font-semibold text-red-700 bg-red-50 p-3 rounded-lg border border-red-200">{error}</p>}
            </div>
        );
    }

    return (
        <div className="mt-3 space-y-3">
            {error && <p className="text-xs font-semibold text-red-700 bg-red-50 p-3 rounded-lg border border-red-200">{error}</p>}
            <button
                type="button"
                onClick={handleSolicitarOTP}
                disabled={estado === "enviando" || !valor.trim()}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 border-2 border-blue-600 bg-blue-50 text-blue-600 font-semibold text-sm rounded-xl disabled:opacity-50"
            >
                {estado === "enviando" ? "Enviando código..." : `Verificar ${campoEtiqueta}`}
            </button>
            <div className="flex items-start gap-2 p-3 bg-gray-50 border border-gray-200 rounded-lg">
                <Lock size={14} className="text-gray-500 shrink-0 mt-0.5" />
                <div className="text-xs text-gray-600">
                    <p className="font-semibold">Verificación requerida</p>
                    <p>Recibirás un código de 6 dígitos para confirmar.</p>
                </div>
            </div>
        </div>
    );
}
