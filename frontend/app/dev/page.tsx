"use client";

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { extractErrorMessage } from "@/lib/api";
import { AxiosError } from "axios";
import { sileo } from "@/lib/sileo";
import { Mail, Lock, Eye, EyeOff, Loader2, Code2 } from "lucide-react";
import DocsPortalButton from "@/components/DocsPortalButton";
import Image from "next/image";
import Link from "next/link";

export default function DevPage() {
    const { user, isLoading, login, logout } = useAuth();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <Loader2 size={32} className="animate-spin text-green-700" />
            </div>
        );
    }

    if (user && user.rol === "dev") {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
                <div className="bg-panel-bg rounded-2xl shadow-sm border border-gray-500 p-8 max-w-md w-full text-center">
                    <div className="size-16 bg-green-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <Code2 size={32} className="text-green-700" />
                    </div>
                    <h1 className="text-xl font-bold text-gray-900 mb-2">
                        Documentación para Desarrolladores
                    </h1>
                    <p className="text-sm text-gray-500 mb-6">
                        Solicita un código de verificación a tu correo para acceder a la documentación técnica.
                    </p>
                    <DocsPortalButton rol="dev" />
                    <div className="mt-6 pt-4 border-t border-gray-100 text-center">
                        <Link
                            href="/"
                            className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
                            onClick={(e) => {
                                e.preventDefault();
                                logout();
                            }}
                        >
                            Cerrar sesión
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    async function handleLogin(e: React.FormEvent) {
        e.preventDefault();
        setSubmitting(true);
        try {
            await login(email, password, "dev");
        } catch (err) {
            if (err instanceof AxiosError) {
                if (err.response?.status === 401) sileo.error({ description: "Correo o contraseña incorrectos." });
                else if (err.response?.status === 403) sileo.error({ description: extractErrorMessage(err) || "Cuenta desactivada." });
                else sileo.error({ description: "Error al iniciar sesión." });
            } else if (err instanceof Error) {
                sileo.error({ description: err.message });
            }
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4">
            <div className="w-full max-w-sm">
                <div className="flex justify-center mb-4">
                    <Image src="/img_uniputumayo/logo.svg" alt="UniPutumayo" width={80} height={40} priority sizes="80px" />
                </div>
                <h2 className="text-center text-2xl font-black text-gray-900 tracking-tight uppercase mb-1">
                    Acceso Desarrolladores
                </h2>
                <p className="text-center text-xs text-gray-500 font-medium italic mb-5">
                    Ingresa tus credenciales de desarrollador
                </p>

                <div className="bg-panel-bg py-6 px-6 shadow-xl rounded-2xl border border-gray-100">
                    <form className="space-y-4" onSubmit={handleLogin}>
                        <div>
                            <label htmlFor="dev-email" className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Correo Electrónico</label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300" size={16} />
                                <input
                                    id="dev-email"
                                    type="email"
                                    required
                                    className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-100 rounded-lg focus:ring-2 focus:ring-green-600 focus:bg-white transition-all text-sm font-medium"
                                    placeholder="dev@uniputumayo.edu.co"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="dev-password" className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Contraseña</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300" size={16} />
                                <input
                                    id="dev-password"
                                    type={showPassword ? "text" : "password"}
                                    required
                                    className="w-full pl-9 pr-10 py-2.5 bg-gray-50 border border-gray-100 rounded-lg focus:ring-2 focus:ring-green-600 focus:bg-white transition-all text-sm font-medium"
                                    placeholder="*************"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500"
                                >
                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full py-3 bg-green-700 text-white rounded-xl font-black uppercase tracking-widest text-xs shadow-lg shadow-green-700/20 hover:bg-green-800 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {submitting ? (
                                <div className="flex items-center justify-center gap-2">
                                    <Loader2 className="animate-spin" size={16} /> Ingresando...
                                </div>
                            ) : "Iniciar Sesión"}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
