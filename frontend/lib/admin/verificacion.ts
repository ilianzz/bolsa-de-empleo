import api from "../api";

export const verificacionApi = {
    solicitarCodigo: (params: {
        campo_nombre: string;
        campo_etiqueta: string;
        campo_tipo: "email" | "tel";
        valor: string;
        nombre_usuario?: string;
    }) =>
        api
            .post<{ mensaje: string }>("/auth/verificacion/solicitar", null, {
                params: {
                    campo_nombre: params.campo_nombre,
                    campo_etiqueta: params.campo_etiqueta,
                    campo_tipo: params.campo_tipo,
                    valor: params.valor,
                    nombre_usuario: params.nombre_usuario || "Usuario",
                },
            })
            .then((r) => r.data),

    confirmarCodigo: (params: {
        campo_nombre: string;
        valor: string;
        codigo: string;
    }) =>
        api
            .post<{ verificado: boolean; campo_nombre: string; valor: string }>(
                "/auth/verificacion/confirmar",
                null,
                { params: { campo_nombre: params.campo_nombre, valor: params.valor, codigo: params.codigo } }
            )
            .then((r) => r.data),
};
