import api from "../api";
import { EncuestaConfigResponse } from "./types";

export const encuestaConfigApi = {
    obtenerConfig: (): Promise<EncuestaConfigResponse> =>
        api
            .get<EncuestaConfigResponse>("/admin/configuracion/encuestas")
            .then((r) => r.data),
};
