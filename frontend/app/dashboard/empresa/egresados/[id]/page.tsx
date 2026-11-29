"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { empresaApi } from "@/lib/empresaApi";
import { PerfilPublicoEmpresaResponse, PerfilPublicoCampoConfig } from "@/lib/types";
import DynamicFieldRenderer from "@/components/register/DynamicFieldRenderer";
import EmpresaLayout from "@/components/empresa/EmpresaLayout";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Briefcase, GraduationCap, Award, ArrowLeft, Loader2, EyeOff
} from "lucide-react";

function buildDynamicFieldsFromCampos(campos: PerfilPublicoCampoConfig[]) {
    return campos.map((c) => ({
        ...c.campo_config,
        tipo_formulario: "graduate" as const,
        is_active: true,
        editable_por_usuario: true,
        requiere_verificacion: false,
        obligatorio: false,
        alto: 1,
        ancho: 12,
        condicionales: null,
        created_at: "",
    }));
}

function buildDynamicValuesFromCampos(campos: PerfilPublicoCampoConfig[]) {
    const vals: Record<string, any> = {};
    campos.forEach((c) => {
        vals[c.campo_config.nombre] = c.valor ?? "";
    });
    return vals;
}

function EgresadoProfilePageInner() {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const id = params.id as string;

    const [perfil, setPerfil] = useState<PerfilPublicoEmpresaResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const postulacionId = searchParams.get("postulacionId") || undefined;

    useEffect(() => {
        const fetchPerfil = async () => {
            try {
                const data = await empresaApi.getPerfilPublicoEgresado(id, postulacionId);
                setPerfil(data);
            } catch (err: any) {
                const status = err?.response?.status;
                if (status === 404) {
                    setError("Este candidato aún no ha configurado su perfil público.");
                } else {
                    setError("No se pudo cargar el perfil del candidato.");
                }
            } finally {
                setLoading(false);
            }
        };
        fetchPerfil();
    }, [id, postulacionId]);

    const getInitials = (name: string) => {
        return name
            .split(" ")
            .map((n) => n[0])
            .slice(0, 2)
            .join("")
            .toUpperCase();
    };

    if (loading) {
        return (
            <EmpresaLayout title="Perfil del Candidato">
                <div className="flex items-center justify-center min-h-[400px]">
                    <Loader2 className="animate-spin text-emerald-600" size={48} />
                </div>
            </EmpresaLayout>
        );
    }

    if (error || !perfil) {
        return (
            <EmpresaLayout title="Perfil del Candidato">
                <div className="max-w-5xl mx-auto space-y-6">
                    <Button
                        variant="ghost"
                        onClick={() => router.back()}
                        className="text-gray-600 hover:bg-gray-100"
                    >
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Volver a postulantes
                    </Button>
                    <div className="text-center mt-20 space-y-4">
                        <div className="size-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
                            <EyeOff className="text-gray-400" size={32} />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-800">
                            {error || "Candidato no encontrado"}
                        </h2>
                        <p className="text-gray-500 max-w-md mx-auto">
                            Este candidato aún no ha configurado la información visible de su perfil público.
                        </p>
                        <Button onClick={() => router.back()} className="mt-4 bg-emerald-600">
                            Volver
                        </Button>
                    </div>
                </div>
            </EmpresaLayout>
        );
    }

    const dynamicFields = buildDynamicFieldsFromCampos(perfil.campos);
    const dynamicValues = buildDynamicValuesFromCampos(perfil.campos);
    const hasDynamicFields = dynamicFields.length > 0;

    // Validar que cv_url sea una URL HTTP/HTTPS válida
    if (perfil.cv_url) {
        const isValidUrl =
            typeof perfil.cv_url === "string" &&
            (perfil.cv_url.startsWith("http://") || perfil.cv_url.startsWith("https://"));
        if (!isValidUrl) {
            console.warn(
                "[EgresadoProfilePage] cv_url inválida (no es HTTP):",
                perfil.cv_url,
            );
        } else {
            console.log(
                "[EgresadoProfilePage] cv_url válida:",
                perfil.cv_url,
            );
        }
    }

    // Sobrescribir cv_url con el CV efectivo (postulación → perfil)
    // para que el FileUploader del DynamicFieldRenderer muestre la HV correcta
    if (perfil.cv_url) {
        dynamicValues["cv_url"] = perfil.cv_url;
        // Si el campo cv_url no está configurado en perfil público, añadirlo sintéticamente
        if (!dynamicFields.find((f) => f.nombre === "cv_url")) {
            dynamicFields.push({
                id: "cv_url",
                nombre: "cv_url",
                etiqueta: "Hoja de vida (PDF)",
                tipo: "file",
                tipo_formulario: "graduate",
                seccion: "Documentos",
                is_active: true,
                editable_por_usuario: false,
                requiere_verificacion: false,
                obligatorio: false,
                alto: 1,
                ancho: 12,
                paso: 0,
                orden: 0,
                opciones: [],
                sub_campos: [],
                placeholder: "",
                descripcion: "Hoja de vida del candidato",
                condicionales: null,
                created_at: "",
            });
        }
    }

    return (
        <EmpresaLayout title="Perfil del Candidato">
            <div className="max-w-5xl mx-auto space-y-6">
                <Button
                    variant="ghost"
                    onClick={() => router.back()}
                    className="text-gray-600 hover:bg-gray-100"
                >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Volver a postulantes
                </Button>

                <div className="bg-panel-bg rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    {/* Header */}
                    <div className="p-8 bg-gray-50 border-b flex flex-col md:flex-row items-center md:items-start gap-6">
                        <Avatar className="size-32 border-4 border-emerald-500 shadow-lg">
                            <AvatarImage
                                src={perfil.foto_perfil_url || undefined}
                                alt={`${perfil.nombres} ${perfil.apellidos}`}
                            />
                            <AvatarFallback className="text-4xl font-bold bg-gray-200 text-gray-600">
                                {getInitials(`${perfil.nombres} ${perfil.apellidos}`)}
                            </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 text-center md:text-left mt-2">
                            <h1 className="text-3xl font-bold text-gray-900">
                                {perfil.nombres} {perfil.apellidos}
                            </h1>
                            {perfil.carreras && perfil.carreras.length > 0 && (
                                <p className="text-lg text-gray-600 mt-2 font-medium">
                                    {perfil.carreras.map((c) => c.nombre).join(", ")}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Body */}
                    <div className="p-8">
                        {/* Carreras */}
                        {perfil.carreras && perfil.carreras.length > 0 && (
                            <section className="mb-8">
                                <h3 className="text-xl font-bold text-gray-900 border-b pb-2 mb-4 flex items-center gap-2">
                                    <GraduationCap className="text-emerald-600" />
                                    Formación Académica
                                </h3>
                                <div className="space-y-3">
                                    {perfil.carreras.map((c, i) => (
                                        <div
                                            key={i}
                                            className="bg-gray-50 p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                                        >
                                            <div>
                                                <h4 className="font-bold text-gray-900">{c.nombre}</h4>
                                                <p className="text-sm text-gray-500">{c.nivel}</p>
                                            </div>
                                            {c.fecha_graduacion && (
                                                <Badge variant="outline" className="border-emerald-200 text-emerald-700 w-fit">
                                                    Egreso: {c.fecha_graduacion}
                                                </Badge>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* Campos configurados por el egresado */}
                        {hasDynamicFields && (
                            <section>
                                <h3 className="text-xl font-bold text-gray-900 border-b pb-2 mb-6">
                                    Información del Candidato
                                </h3>
                                <DynamicFieldRenderer
                                    fields={dynamicFields}
                                    values={dynamicValues}
                                    onChange={() => {}}
                                    showLabels={true}
                                    readOnly={true}
                                    nombreUsuario={`${perfil.nombres} ${perfil.apellidos}`}
                                />
                            </section>
                        )}

                        {/* Sin campos configurados */}
                        {!hasDynamicFields && perfil.carreras && perfil.carreras.length === 0 && (
                            <div className="text-center py-16">
                                <p className="text-gray-400 text-sm">
                                    Este candidato no ha configurado información adicional en su perfil público.
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </EmpresaLayout>
    );
}

export default function EgresadoProfilePage() {
    return (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-gray-500">Cargando...</div>}>
            <EgresadoProfilePageInner />
        </Suspense>
    );
}
