"use client";

// IMPORTACIONES
import Link from "next/link";
import Image from "next/image";
import React, { useState, useEffect, use } from "react";
import {
    Mail,
    Lock,
    Eye,
    EyeOff,
    ArrowRight,
    Loader2,
    AlertTriangle
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { extractErrorMessage } from "@/lib/api";
import { AxiosError } from "axios";
import { Rol } from "@/lib/types";
import { redirect } from "next/navigation";
import { ModalShell } from "@/components/ui/modal";

// COMPONENTE INTERNO: FORMULARIO DE LOGIN
function LoginForm({ rolParam }: { rolParam: Rol }) {
    const { login } = useAuth();

    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [rememberMe, setRememberMe] = useState(false);
    const [formData, setFormData] = useState({ email: "", password: "" });
    const [blocked, setBlocked] = useState(false);
    const [blockCountdown, setBlockCountdown] = useState(0);
    const [errorModal, setErrorModal] = useState<string | null>(null);

    React.useEffect(() => {
        if (typeof window !== "undefined") {
            const savedEmail = localStorage.getItem("remembered_email");
            if (savedEmail) {
                setFormData(prev => ({ ...prev, email: savedEmail }));
                setRememberMe(true);
            }
        }
    }, []);

    const getRoleTitle = (rol: string) => {
        switch (rol) {
            case "egresado": return "Portal de Egresados";
            case "empresa": return "Portal de Empresas";
            case "admin": return "Panel Administrativo";
            case "consultor": return "Portal de Consultoría";
            default: return "Acceso al Sistema";
        }
    };

    // Countdown timer when blocked by rate limit
    useEffect(() => {
        if (!blocked || blockCountdown <= 0) return;
        const timer = setInterval(() => {
            setBlockCountdown(prev => {
                if (prev <= 1) {
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [blocked, blockCountdown]);

    useEffect(() => {
        if (blocked && blockCountdown <= 0) {
            setBlocked(false);
        }
    }, [blocked, blockCountdown]);

    const handleSubmit = async (e: React.SyntheticEvent) => {
        e.preventDefault();
        setIsLoading(true);

        if (rememberMe) localStorage.setItem("remembered_email", formData.email);
        else localStorage.removeItem("remembered_email");

        try {
            await login(formData.email, formData.password, rolParam, rememberMe);
        } catch (err: unknown) {
            let msg: string;
            if (err instanceof Error && err.message.startsWith("Acceso denegado")) {
                msg = err.message;
            } else if (err instanceof AxiosError) {
                if (err.response?.status === 429) {
                    const detail = err.response?.data?.detail;
                    const remaining = typeof detail === 'object' ? detail?.remaining_seconds : 900;
                    const seconds = typeof remaining === 'number' ? remaining : 900;
                    setBlocked(true);
                    setBlockCountdown(seconds);
                    msg = "Demasiados intentos fallidos. Tu cuenta ha sido temporalmente bloqueada. Intenta de nuevo más tarde.";
                } else if (err.response?.status === 401) msg = "Correo o contraseña incorrectos. Verifica tus datos e intenta nuevamente.";
                else if (err.response?.status === 403) msg = extractErrorMessage(err) || "Cuenta desactivada. Contacta al administrador del sistema.";
                else msg = "Ha ocurrido un error al iniciar sesión. Intenta nuevamente.";
            } else {
                msg = "Ha ocurrido un error al iniciar sesión. Intenta nuevamente.";
            }
            setErrorModal(msg);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4">
            <div className="w-full max-w-sm">
                <div className="flex justify-center mb-4">
                    <Link href="/login">
                        <Image src="/img_uniputumayo/logo.svg" alt="UniPutumayo" width={80} height={40} priority sizes="80px" />
                    </Link>
                </div>
                <h2 className="text-center text-2xl font-black text-gray-900 tracking-tight uppercase mb-1">
                    {getRoleTitle(rolParam)}
                </h2>
                <p className="text-center text-xs text-gray-500 font-medium italic mb-5">
                    {"Ingresa tus credenciales para continuar"}
                </p>

                <div className="bg-panel-bg py-6 px-6 shadow-xl rounded-2xl border border-gray-500">
                    <form className="space-y-4" onSubmit={handleSubmit}>
                        <div>
                            <label htmlFor="login-email" className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">{"Correo Electrónico"}</label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300" size={16} />
                                <input
                                    id="login-email"
                                    type="email"
                                    required
                                    disabled={blocked}
                                    className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-500 rounded-lg focus:ring-2 focus:ring-primary-blue focus:bg-white transition-all text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                                    placeholder={rolParam === 'empresa' ? "empresa@gmail.com" : "usuario@itp.edu.co"}
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="login-password" className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">{"Contraseña"}</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300" size={16} />
                                <input
                                    id="login-password"
                                    type={showPassword ? "text" : "password"}
                                    required
                                    disabled={blocked}
                                    className="w-full pl-9 pr-10 py-2.5 bg-gray-50 border border-gray-500 rounded-lg focus:ring-2 focus:ring-primary-blue focus:bg-white transition-all text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                                    placeholder={"*************"}
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-500"
                                >
                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>

                        <div className="flex items-center justify-between">
                            <label className="flex items-center gap-2 cursor-pointer group">
                                <input
                                    type="checkbox"
                                    className="size-3.5 rounded border-gray-300 text-primary-blue focus:ring-primary-blue"
                                    checked={rememberMe}
                                    onChange={(e) => setRememberMe(e.target.checked)}
                                />
                                <span className="text-[10px] font-bold text-gray-500 group-hover:text-gray-700 transition-colors uppercase tracking-tighter">{"Recordarme"}</span>
                            </label>
                            <Link href="/forgot-password" className="text-[10px] font-bold text-primary-blue hover:text-orange-500 transition-colors uppercase tracking-tighter">
                                {"¿Olvidaste tu contraseña?"}
                            </Link>
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading || blocked}
                            className="w-full py-3 bg-primary-blue text-white rounded-xl font-black uppercase tracking-widest text-xs shadow-lg shadow-primary-blue/20 hover:bg-primary-orange transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {blocked ? (
                                <span>{`Bloqueado ${Math.floor(blockCountdown / 60)}:${String(blockCountdown % 60).padStart(2, '0')}`}</span>
                            ) : isLoading ? (
                                <div className="flex items-center justify-center gap-2">
                                    <Loader2 className="animate-spin" size={16} /> {"Procesando..."}
                                </div>
                            ) : "Iniciar Sesión"}
                        </button>
                    </form>

                    <div className="mt-5 pt-4 border-t border-gray-100 text-center">
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">{"¿No tienes cuenta?"}</p>
                        <Link
                            href={rolParam === 'empresa' ? "/register?rol=empresa" : "/register"}
                            className="inline-flex items-center gap-1.5 text-xs font-black text-primary-blue hover:text-primary-orange transition-colors"
                        >
                            {rolParam === 'empresa' ? "REGISTRAR MI EMPRESA" : "CREAR MI CUENTA"}
                            <ArrowRight size={14} />
                        </Link>
                    </div>
                </div>
                
                <div className="mt-4 text-center">
                    <button type="button" onClick={() => window.history.back()} className="text-[10px] font-black text-gray-300 hover:text-gray-500 uppercase tracking-widest transition-colors">
                        {"← Cambiar Perfil"}
                    </button>
                </div>
            </div>

            <ModalShell open={errorModal !== null} onClose={() => setErrorModal(null)} title={"Error de inicio de sesión"}>
                <div className="flex flex-col items-center text-center gap-4 py-2">
                    <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center">
                        <AlertTriangle className="w-7 h-7 text-red-600" />
                    </div>
                    <p className="text-sm text-gray-600">{errorModal}</p>
                </div>
            </ModalShell>
        </div>
    );
}

// COMPONENTE PRINCIPAL (Login Page)
export default function LoginPage({ searchParams }: { searchParams: Promise<{ rol?: string }> }) {
    const { rol } = use(searchParams);

    // Validar si el rol es uno de los permitidos - si no hay rol, usar egresado por defecto para evitar bucle /
    const validRoles: Rol[] = ["egresado", "empresa", "admin", "consultor"];
    const rolParam = (rol as Rol) && validRoles.includes(rol as Rol) ? (rol as Rol) : ("egresado" as Rol);

    return <LoginForm rolParam={rolParam} />;
}
