// IMPORTACIONES
import { useReducer, useCallback, useEffect } from "react";
import {
    campoDinamicoApi,
    pasosAdminApi,
    seccionesAdminApi,
    CampoDinamicoItem,
    PasoConfigItem,
    SeccionConfigItem
} from "@/lib/adminApi";
import { extractErrorMessage } from "@/lib/api";
import { TIPOS, ICONOS_DISPONIBLES } from "../constants";
import { State, Action, initialState, reducer } from "./state";
import { DropResult } from "@hello-pangea/dnd";
import { sileo } from "@/lib/sileo";

// HOOK PRINCIPAL
export function useCamposDinamicos() {
    const [state, dispatch] = useReducer(reducer, initialState);

    const cargar = useCallback(async () => {
        dispatch({ type: "FETCH_START" });
        try {
            const [fieldsData, stepsData, seccionesData] = await Promise.all([
                campoDinamicoApi.listar(state.tipoForm),
                pasosAdminApi.listar(state.tipoForm),
                seccionesAdminApi.listar(state.tipoForm)
            ]);
            dispatch({
                type: "FETCH_SUCCESS",
                payload: { campos: fieldsData, pasosConfig: stepsData, secciones: seccionesData }
            });
        } catch (error) {
            sileo.error({ description: "Error al cargar la configuración." });
            dispatch({ type: "SET_LOADING", payload: false });
        }
    }, [state.tipoForm]);
    // EFECTOS (Side Effects)
    useEffect(() => { cargar(); }, [cargar]);

    const abrirModal = (campo?: CampoDinamicoItem, pasoInicial?: number) => {
        if (campo) {
            dispatch({ type: "SET_EDIT_ID", payload: campo.id });
            dispatch({
                type: "SET_FORM",
                payload: {
                    tipo_formulario: campo.tipo_formulario,
                    nombre: campo.nombre,
                    etiqueta: campo.etiqueta,
                    tipo: campo.tipo,
                    obligatorio: campo.obligatorio,
                    orden: campo.orden,
                    ancho: campo.ancho,
                    alto: campo.alto || 1,
                    paso: campo.paso,
                    editable_por_usuario: campo.editable_por_usuario !== false,
                    requiere_verificacion: campo.requiere_verificacion === true,
                    placeholder: campo.placeholder || "",
                    seccion: campo.seccion || "",
                    opciones: campo.opciones || [],
                    sub_campos: campo.sub_campos || [],
                }
            });
        } else {
            dispatch({ type: "SET_EDIT_ID", payload: null });
            // Usar el paso del contenedor si se pasa (evita que siempre vaya al paso 1)
            const pasoAsignado = pasoInicial ?? (
                state.pasosConfig.length > 0
                    ? state.pasosConfig[0].paso
                    : 1
            );
            dispatch({
                type: "SET_FORM",
                payload: {
                    tipo_formulario: state.tipoForm,
                    nombre: "",
                    etiqueta: "",
                    tipo: "text",
                    obligatorio: false,
                    orden: state.campos.length > 0 ? Math.max(...state.campos.map(c => c.orden)) + 1 : 1,
                    ancho: 12,
                    alto: 1,
                    paso: pasoAsignado,
                    editable_por_usuario: true,
                    requiere_verificacion: false,
                    placeholder: "",
                    seccion: "",
                    opciones: [],
                    sub_campos: [],
                }
            });
        }
        dispatch({ type: "SET_MODAL", payload: true });
    };
    // FUNCIONES AUXILIARES / HANDLERS
    const guardar = async () => {
        if (!state.form.nombre.trim() || !state.form.etiqueta.trim()) return;
        dispatch({ type: "SET_GUARDANDO", payload: true });
        try {
            if (state.editId) {
                await campoDinamicoApi.actualizar(state.editId, state.form);
                sileo.success({ description: "Campo actualizado exitosamente." });
            } else {
                await campoDinamicoApi.crear(state.form);
                sileo.success({ description: "Campo creado exitosamente." });
            }
            dispatch({ type: "SET_MODAL", payload: false });
            cargar();
        } catch {
            sileo.error({ description: state.editId ? "Error al actualizar." : "Error al crear." });
        } finally {
            dispatch({ type: "SET_GUARDANDO", payload: false });
        }
    };
    // FUNCIONES AUXILIARES / HANDLERS
    const eliminar = async (id: string) => {
        try {
            await campoDinamicoApi.eliminar(id);
            sileo.success({ description: "Campo eliminado." });
            dispatch({ type: "SET_ELIM_CONFIRM", payload: null });
            cargar();
        } catch {
            sileo.error({ description: "Error al eliminar." });
        }
    };
    // FUNCIONES AUXILIARES / HANDLERS
    const onDragEnd = async (result: DropResult) => {
        const { source, destination, draggableId } = result;
        if (!destination) return;
        if (source.droppableId === destination.droppableId && source.index === destination.index) return;

        dispatch({ type: "SET_REORDENANDO", payload: true });

        // 1. Obtener datos de destino
        let destSeccion = "";
        let destPaso = 1;

        if (destination.droppableId.startsWith("seccion-")) {
            const secId = destination.droppableId.replace("seccion-", "");
            const sec = state.secciones.find(s => s.id === secId);
            if (sec) {
                destSeccion = sec.titulo;
                destPaso = sec.paso;
            }
        } else if (destination.droppableId.startsWith("sin-seccion-")) {
            destPaso = parseInt(destination.droppableId.replace("sin-seccion-", ""));
            destSeccion = "";
        }

        // 2. Crear nueva lista de campos manipulada
        const currentFields = [...state.campos];
        const movedFieldIdx = currentFields.findIndex(c => c.id === draggableId);
        if (movedFieldIdx === -1) {
            dispatch({ type: "SET_REORDENANDO", payload: false });
            return;
        }

        const [movedField] = currentFields.splice(movedFieldIdx, 1);
        
        // Actualizar datos de ubicación del campo movido
        const updatedMovedField = { 
            ...movedField, 
            seccion: destSeccion, 
            paso: destPaso 
        };

        // 3. Reconstruir el orden global paso a paso
        // Primero, separamos todos los campos por su grupo (paso + sección)
        let globalFields: CampoDinamicoItem[] = [];
        const uniqueSteps = Array.from(new Set([
            ...state.pasosConfig.map(p => p.paso), 
            ...state.campos.map(c => c.paso),
            destPaso
        ])).sort((a, b) => a - b);

        for (const p of uniqueSteps) {
            // Secciones del paso
            const stepSections = state.secciones
                .filter(s => s.paso === p)
                .sort((a, b) => a.orden - b.orden);

            // Campos sueltos de este paso
            let camposSueltos = currentFields
                .filter(c => c.paso === p && (!c.seccion || !state.secciones.some(s => s.titulo === c.seccion && s.paso === p)))
                .sort((a, b) => a.orden - b.orden);

            if (destPaso === p && !destSeccion) {
                camposSueltos.splice(destination.index, 0, updatedMovedField);
            }
            globalFields = [...globalFields, ...camposSueltos];

            // Campos por cada sección
            for (const s of stepSections) {
                let camposSec = currentFields
                    .filter(c => c.paso === p && c.seccion === s.titulo)
                    .sort((a, b) => a.orden - b.orden);

                if (destPaso === p && destSeccion === s.titulo) {
                    camposSec.splice(destination.index, 0, updatedMovedField);
                }
                globalFields = [...globalFields, ...camposSec];
            }
        }

        // 4. Asignar orden incremental definitivo
        const reorderedFields = globalFields.map((c, i) => ({
            ...c,
            orden: i + 1
        }));

        // 5. Actualizar estado y persistir
        dispatch({ type: "SET_CAMPOS", payload: reorderedFields });

        try {
            // Sincronizar ubicación primero (sin orden, ya se envía en reordenar)
            await campoDinamicoApi.actualizar(draggableId, { 
                seccion: destSeccion, 
                paso: destPaso,
            });
            
            // Sincronizar todos los órdenes
            await campoDinamicoApi.reordenar(reorderedFields.map(i => ({ id: i.id, orden: i.orden })));
            
            // Disparar evento para que layouts recarguen campos dinámicos
            window.dispatchEvent(new CustomEvent('campos-reordered', { detail: { tipo: state.tipoForm } }));
            
            sileo.success({ description: "Orden actualizado correctamente." });
        } catch (error) {
            console.error("Error al persistir orden:", error);
            sileo.error({ description: "Error al sincronizar con el servidor." });
            cargar();
        } finally {
            dispatch({ type: "SET_REORDENANDO", payload: false });
        }
    };
    // FUNCIONES AUXILIARES / HANDLERS
    const abrirPasoModal = (paso?: PasoConfigItem & { id: string }) => {
        if (paso && !paso.id?.startsWith("virtual")) {
            dispatch({ type: "SET_PASO_EDIT_ID", payload: paso.id });
            dispatch({
                type: "SET_PASO_FORM",
                payload: {
                    paso: paso.paso,
                    tipo_formulario: paso.tipo_formulario,
                    titulo: paso.titulo,
                    descripcion: paso.descripcion || "",
                    icono: paso.icono || "Layout",
                }
            });
        }         else {
            // Caso creación o virtual
            dispatch({ type: "SET_PASO_EDIT_ID", payload: null });
            
            // Calcular el número del siguiente paso considerando config real Y campos existentes
            const pasosConfigurados = state.pasosConfig.map(p => p.paso);
            const pasosConCampos = state.campos.map(c => c.paso);
            const todosLosPasosOcupados = Array.from(new Set([...pasosConfigurados, ...pasosConCampos]));
            
            const maxPaso = todosLosPasosOcupados.length > 0 ? Math.max(...todosLosPasosOcupados) : 0;
            const nextPaso = paso ? paso.paso : (maxPaso + 1);



            dispatch({
                type: "SET_PASO_FORM",
                payload: {
                    paso: nextPaso,
                    tipo_formulario: state.tipoForm,
                    // Si es virtual (paso != null), permitimos ver su título actual aunque sea genérico
                    // Si es creación pura (paso == null), dejamos el título vacío
                    titulo: paso ? (paso.titulo || "Información General") : "",
                    descripcion: paso?.descripcion || "",
                    icono: paso?.icono || "Layout",
                }
            });
        }
        dispatch({ type: "SET_PASO_MODAL", payload: true });
    };
    // FUNCIONES AUXILIARES / HANDLERS
    const guardarPaso = async () => {
        if (!state.pasoForm.titulo.trim()) {
            sileo.error({ description: "El título del paso es obligatorio." });
            return;
        }
        dispatch({ type: "SET_GUARDANDO_PASO", payload: true });
        
        const payload = {
            paso: Number(state.pasoForm.paso),
            tipo_formulario: state.pasoForm.tipo_formulario,
            titulo: state.pasoForm.titulo.trim(),
            descripcion: state.pasoForm.descripcion?.trim() || "",
            icono: state.pasoForm.icono || "Layout"
        };

        // --- LÓGICA DE UPSERT ROBUSTA ---
        // Buscamos si el paso YA existe en la base de datos (pasos registrados realmente)
        const pasoExistente = state.pasosConfig.find(p => p.paso === payload.paso);
        const targetId = state.pasoEditId || pasoExistente?.id;



        try {
            if (targetId && !targetId.startsWith("virtual")) {
    
                await pasosAdminApi.actualizar(targetId, payload);
                sileo.success({ description: "Configuración del paso actualizada exitosamente." });
            } else {
                await pasosAdminApi.crear(payload);
                sileo.success({ description: "Configuración del paso creada exitosamente." });
            }
            dispatch({ type: "SET_PASO_MODAL", payload: false });
            cargar();
        } catch (rawError: unknown) {
            const error = rawError as { response?: { data?: { message?: string; detail?: string }; status?: number } };
            const errorMsg = extractErrorMessage(error)
                || (state.pasoEditId ? "Error al actualizar el paso." : "Error al crear el paso.");
                
            sileo.error({ 
                description: String(errorMsg)
            });
        } finally {
            dispatch({ type: "SET_GUARDANDO_PASO", payload: false });
        }
    };
    // FUNCIONES AUXILIARES / HANDLERS
    const eliminarPaso = async (id: string) => {
        if (!window.confirm("¿Estás seguro de eliminar este paso? Los campos asociados no se borrarán, pero perderán su configuración de etapa visual.")) return;
        
        try {
            await pasosAdminApi.eliminar(id);
            sileo.success({ description: "Configuración del paso eliminada." });
            cargar();
        } catch (error) {
            sileo.error({ description: "No se pudo eliminar el paso." });
        }
    };

    const abrirSeccionModal = (pasoNum: number, seccion?: SeccionConfigItem) => {
        if (seccion) {
            dispatch({ type: "SET_SECCION_EDIT_ID", payload: seccion.id });
            dispatch({
                type: "SET_SECCION_FORM",
                payload: {
                    tipo_formulario: seccion.tipo_formulario,
                    titulo: seccion.titulo,
                    paso: seccion.paso,
                    orden: seccion.orden,
                }
            });
        } else {
            dispatch({ type: "SET_SECCION_EDIT_ID", payload: null });
            const seccionesDelPaso = state.secciones.filter(s => s.paso === pasoNum);
            const nextOrden = seccionesDelPaso.length > 0
                ? Math.max(...seccionesDelPaso.map(s => s.orden)) + 1
                : 1;
            dispatch({
                type: "SET_SECCION_FORM",
                payload: {
                    tipo_formulario: state.tipoForm,
                    titulo: "",
                    paso: pasoNum,
                    orden: nextOrden,
                }
            });
        }
        dispatch({ type: "SET_SECCION_MODAL", payload: true });
    };

    const guardarSeccion = async () => {
        if (!state.seccionForm.titulo.trim()) return;
        dispatch({ type: "SET_GUARDANDO_SECCION", payload: true });
        try {
            if (state.seccionEditId) {
                await seccionesAdminApi.actualizar(state.seccionEditId, state.seccionForm);
                sileo.success({ description: "Sección actualizada exitosamente." });
            } else {
                await seccionesAdminApi.crear(state.seccionForm);
                sileo.success({ description: "Sección creada exitosamente." });
            }
            dispatch({ type: "SET_SECCION_MODAL", payload: false });
            cargar();
        } catch {
            sileo.error({ description: state.seccionEditId ? "Error al actualizar la sección." : "Error al crear la sección." });
        } finally {
            dispatch({ type: "SET_GUARDANDO_SECCION", payload: false });
        }
    };

    const eliminarSeccion = async (id: string) => {
        try {
            await seccionesAdminApi.eliminar(id);
            sileo.success({ description: "Sección eliminada." });
            cargar();
        } catch {
            sileo.error({ description: "Error al eliminar la sección." });
        }
    };
    // RETORNO DE VALORES
    return {
        ...state,
        dispatch,
        cargar,
        abrirModal,
        guardar,
        eliminar,
        onDragEnd,
        abrirPasoModal,
        guardarPaso,
        eliminarPaso,
        abrirSeccionModal,
        guardarSeccion,
        eliminarSeccion,
        TIPOS,
        ICONOS_DISPONIBLES
    };
}
