import { useCallback, useEffect, useRef, useState } from "react";
import { sileo } from "sileo";
import { empresaApi } from "@/lib/empresaApi";
import { campoDinamicoPublicApi } from "@/lib/adminApi";
import type { CampoDinamicoItem, PasoConfigItem, SeccionConfigItem } from "@/lib/adminApi";
import type { FormularioConfiguracion } from "@/lib/types";

type LoaderState = {
    loading: boolean;
    campos: CampoDinamicoItem[];
    pasos: PasoConfigItem[];
    secciones: SeccionConfigItem[];
    error: string | null;
};

type CustomFetcher = () => Promise<{ pasos?: PasoConfigItem[]; secciones?: SeccionConfigItem[]; campos?: CampoDinamicoItem[] }>;

export function useDynamicFieldsLoader(type: string, customFetcher?: CustomFetcher) {
    const [state, setState] = useState<LoaderState>({
        loading: true,
        campos: [],
        pasos: [],
        secciones: [],
        error: null,
    });
    const fetcherRef = useRef(customFetcher);
    fetcherRef.current = customFetcher;

    const loadData = useCallback(async () => {
        setState((prev) => ({ ...prev, loading: true, error: null }));
        try {
            const isCompanyProfile = type === "company";
            const isGraduateProfile = type === "graduate";

            if (!isCompanyProfile && !isGraduateProfile && type !== "convocatoria") {
                throw new Error(`Tipo no soportado: ${type}`);
            }

            const currentFetcher = fetcherRef.current;

            const fuente = type === "convocatoria"
                ? currentFetcher
                    ? await currentFetcher()
                    : await empresaApi.getConfiguracionCampos() as any
                : {
                    campos: await campoDinamicoPublicApi.listar(type as "graduate" | "company"),
                    pasos: await campoDinamicoPublicApi.listarPasos(type as "graduate" | "company"),
                    secciones: await campoDinamicoPublicApi.listarSecciones(type as "graduate" | "company"),
                };

            const pasos = fuente.pasos || [];
            const secciones = fuente.secciones || [];
            const campos = fuente.campos || [];

            const camposActivos = campos
                .filter((c: CampoDinamicoItem) => c.is_active)
                .map((c: CampoDinamicoItem) => ({
                    ...c,
                    paso: c.paso && c.paso > 0 ? c.paso : 1,
                }))
                .sort((a: CampoDinamicoItem, b: CampoDinamicoItem) => a.orden - b.orden);

            const pasosNormalizados = pasos
                .map((p: PasoConfigItem) => ({
                    ...p,
                    paso: p.paso > 0 ? p.paso : 1,
                }))
                .sort((a: PasoConfigItem, b: PasoConfigItem) => a.paso - b.paso);

            const pasosConstruidos = pasosNormalizados.filter((p: PasoConfigItem) =>
                camposActivos.some((c: CampoDinamicoItem) => c.paso === p.paso)
            );

            const pasosFinales = pasosConstruidos.length > 0
                ? pasosConstruidos
                : camposActivos.length > 0
                    ? [{ id: `${type}-default-step`, paso: 1, tipo_formulario: type as any, titulo: "Información", descripcion: "", icono: "Layout" }]
                    : [];

            setState({
                loading: false,
                campos: camposActivos,
                pasos: pasosFinales,
                secciones,
                error: null,
            });
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : "Error desconocido";
            console.error("Error cargando campos dinámicos:", errorMessage);
            sileo.error({ description: `Error al cargar campos dinámicos: ${errorMessage}` });
            setState((prev) => ({
                ...prev,
                loading: false,
                error: errorMessage,
            }));
        }
    }, [type]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    return { ...state, refetch: loadData };
}
