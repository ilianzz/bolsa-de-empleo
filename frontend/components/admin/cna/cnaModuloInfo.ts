export interface CNAInfoContent {
    titulo: string;
    queEvalua: string;
    fuentes: string;
    acreditacion: string;
    interpretacion: string;
}

export const CNA_SECCION_EVALUADOS: CNAInfoContent = {
    titulo: "Indicadores evaluables CNA",
    queEvalua:
        "Compara métricas institucionales contra metas de referencia para procesos de acreditación. Cada indicador muestra si la institución cumple, no cumple o aún no tiene datos suficientes.",
    fuentes:
        "Contratos laborales, experiencia profesional, encuesta de pertinencia, emprendimientos, participación institucional y formación continua registrada en el sistema de egresados.",
    acreditacion:
        "Estos indicadores apoyan los criterios CNA de inserción laboral (M1), pertinencia (M3), impacto (M4), formación continua (M5) y participación (M6).",
    interpretacion:
        "Cumplir una meta significa que el valor observado alcanza el umbral definido. «Sin datos» indica que aún no hay registros para calcular el indicador; no debe interpretarse como incumplimiento.",
};

export const CNA_MODULO_INFO: Record<string, CNAInfoContent> = {
    empleabilidad_real: {
        titulo: "Empleabilidad real",
        queEvalua:
            "Inserción laboral verificada de egresados: tasa global, desglose por programa, nivel de formación, cohortes, programas con mejor desempeño y tiempo al primer empleo.",
        fuentes:
            "Egresados con carrera registrada (EgresadoCarrera) cruzados con contratos activos o aceptados (Contrato), más datos de trayectoria del Egresado.",
        acreditacion:
            "Responde al Módulo 1 CNA — estadísticas de inserción laboral, empleabilidad por programa y seguimiento de trayectoria.",
        interpretacion:
            "La tasa se calcula sobre egresados con vínculo laboral confirmado en el sistema. El tiempo al primer empleo refleja la velocidad de transición al mercado.",
    },
    modalidad_contrato: {
        titulo: "Modalidad de contratación",
        queEvalua:
            "Cómo se vinculan los egresados al mercado: tipo de contrato, modalidad de trabajo, nivel del cargo y sectores que más contratan.",
        fuentes:
            "Contratos con estado activo o aceptado, incluyendo tipo_contrato, modalidad_contrato, nivel_cargo y empresa_sector.",
        acreditacion:
            "Aporta evidencia sobre calidad y estabilidad de la inserción laboral (Módulo 1 CNA).",
        interpretacion:
            "Una alta proporción de contratos indefinidos o de nivel profesional sugiere inserción de calidad; las prácticas reflejan transición al mercado.",
    },
    salarios_detalle: {
        titulo: "Análisis salarial detallado",
        queEvalua:
            "Distribución de ingresos en rangos SMMLV, salario modal y estimaciones por carrera y nivel educativo.",
        fuentes:
            "Campo rango_salarial de contratos activos; estimaciones numéricas a partir de rangos institucionales.",
        acreditacion:
            "Corresponde al Módulo 2 CNA — indicadores de ingresos y calidad de la inserción.",
        interpretacion:
            "Los rangos agrupan salarios para proteger datos personales; la moda indica el rango más frecuente entre egresados empleados.",
    },
    convocatorias_activas: {
        titulo: "Convocatorias activas",
        queEvalua:
            "Oferta laboral gestionada por la bolsa: convocatorias aprobadas, vacantes, habilidades demandadas y ubicaciones con mayor oferta.",
        fuentes:
            "Convocatorias aprobadas y activas publicadas por empresas en la plataforma.",
        acreditacion:
            "Relacionado con Módulo 7 CNA — necesidades del mercado y vinculación universidad–sector productivo.",
        interpretacion:
            "Muestra la demanda real captada por el sistema; complementa el seguimiento de egresados ya vinculados.",
    },
    postulaciones_analisis: {
        titulo: "Análisis de postulaciones",
        queEvalua:
            "Dinámica de búsqueda de empleo: volumen de postulaciones, tasa de éxito real (contratos aceptados/activos vs postulaciones), ratio postulaciones por vacante y carreras más activas.",
        fuentes:
            "Registros de Postulacion vinculados a contratos reales (Contrato) con estado aceptado o activo.",
        acreditacion:
            "Evidencia de seguimiento activo y articulación con el mercado laboral (Módulos 1 y 8 CNA).",
        interpretacion:
            "La tasa de éxito se calcula con contratos reales aceptados/activos, no con estados de postulación, para mayor precisión.",
    },
    contratos_analisis: {
        titulo: "Análisis de contratos",
        queEvalua:
            "Ciclo de vida contractual: estados, duración, conversión postulación→contrato, evaluación del empleador y principales empresas contratantes.",
        fuentes:
            "Contratos, postulaciones y evaluaciones registradas por empresas.",
        acreditacion:
            "Fortalece el seguimiento de inserción y la relación institución–empleador (Módulos 1 y 8 CNA).",
        interpretacion:
            "La duración promedio y la evaluación del empleador reflejan sostenibilidad del vínculo y desempeño del egresado.",
    },
    pertinencia: {
        titulo: "Pertinencia del programa",
        queEvalua:
            "Percepción de los egresados sobre utilidad de la formación, satisfacción, cobertura de la encuesta, competencias utilizadas y brechas detectadas.",
        fuentes:
            "Encuesta de pertinencia respondida por egresados (EncuestaPertinencia).",
        acreditacion:
            "Responde al Módulo 3 CNA — pertinencia y correspondencia formación–empleo.",
        interpretacion:
            "Promedios ≥ 4/5 en satisfacción o pertinencia sugieren formación alineada al ejercicio laboral; las brechas orientan mejoras curriculares.",
    },
    trayectoria_laboral: {
        titulo: "Trayectoria y seguimiento",
        queEvalua:
            "Vinculación laboral verificada, tiempo al primer empleo, tipos de vinculación, nivel de cargo y ubicación geográfica del empleo.",
        fuentes:
            "Contratos, experiencia laboral, estado laboral del egresado y fechas de graduación.",
        acreditacion:
            "Núcleo del Módulo 1 y Módulo 8 CNA — seguimiento de egresados y trayectoria profesional.",
        interpretacion:
            "Menor tiempo al primer empleo y mayor tasa de vinculación indican efectividad del programa en la transición al mercado.",
    },
    colocacion_empleo: {
        titulo: "Tasa de colocación en empleo",
        queEvalua:
            "Porcentaje de egresados que consiguen empleo en distintos plazos (≤3, ≤6, ≤12 meses) post-graduación. Distribución temporal de la colocación.",
        fuentes:
            "EgresadoCarrera.fecha_graduacion cruzado con Contrato.fecha_inicio.",
        acreditacion:
            "Responde al Módulo 1 CNA — indicador clave de inserción laboral y transición al mercado.",
        interpretacion:
            "Mayor porcentaje en ≤3 meses indica inserción rápida; la distribución temporal ayuda a identificar programas con mejor transición.",
    },
    diversidad_sectores: {
        titulo: "Diversidad de sectores económicos",
        queEvalua:
            "Distribución de egresados por sector/industria contratante, índice de diversidad sectorial (Shannon/Herfindahl), y evolución temporal por carrera.",
        fuentes:
            "Contratos con empresa_sector, cruzados por carrera del egresado.",
        acreditacion:
            "Aporta al Módulo 1 y Módulo 7 CNA — calidad de inserción y vinculación con el tejido productivo.",
        interpretacion:
            "Un índice de diversidad alto sugiere que los egresados se insertan en múltiples sectores, reduciendo dependencia de un solo rubro.",
    },
    retencion_laboral: {
        titulo: "Tasa de retención laboral",
        queEvalua:
            "Porcentaje de egresados que se mantienen >6 meses, >1 año, >2 años en el mismo empleo. Duración promedio por tipo de contrato y tasa de renovación.",
        fuentes:
            "Contrato.fecha_inicio, Contrato.fecha_fin, Contrato.estado y contratos subsecuentes con la misma empresa.",
        acreditacion:
            "Evidencia de estabilidad laboral (Módulo 1 CNA) y calidad de la inserción profesional.",
        interpretacion:
            "Alta retención (>1 año) indica inserción de calidad; baja retención puede señalar desajuste formación-empleo o condiciones precarias.",
    },
    distribucion_geografica: {
        titulo: "Distribución geográfica del empleo",
        queEvalua:
            "Ubicación de los empleos de egresados: agrupación por ciudad/región, mapa de calor, y concentración geográfica por carrera.",
        fuentes:
            "Convocatoria.ubicacion, Contrato.empresa_nombre y datos de ubicación del egresado.",
        acreditacion:
            "Complementa Módulo 1 y Módulo 8 CNA — seguimiento de la migración laboral y cobertura regional.",
        interpretacion:
            "Alta concentración en pocas ciudades puede indicar dependencia regional; dispersión geográfica sugiere empleabilidad amplia.",
    },
    impacto_convocatorias: {
        titulo: "Impacto de convocatorias",
        queEvalua:
            "Efectividad de la bolsa de empleo: aplicaciones por convocatoria, tiempo promedio para llenar vacantes, tasa de cobertura y promedio de postulantes.",
        fuentes:
            "Convocatorias, postulaciones asociadas y contratos derivados.",
        acreditacion:
            "Evidencia para Módulo 7 y Módulo 8 CNA — articulación universidad-sector productivo y seguimiento.",
        interpretacion:
            "Alta tasa de cobertura (>80%) y bajo tiempo de llenado indican una bolsa de empleo eficiente y convocatorias bien diseñadas.",
    },
    participacion_egresados: {
        titulo: "Participación en convocatorias",
        queEvalua:
            "% de egresados que se postulan al menos una vez, frecuencia de postulación y tasa de re-postulación en la bolsa de empleo.",
        fuentes:
            "Registros de postulación vinculados a egresados activos en el sistema.",
        acreditacion:
            "Apoya Módulo 6 y Módulo 8 CNA — participación institucional y seguimiento de egresados.",
        interpretacion:
            "Una tasa de re-postulación alta sugiere compromiso con la búsqueda activa; baja participación puede indicar desinterés o inserción ya lograda.",
    },
    promociones_ascensos: {
        titulo: "Tasa de promociones y ascensos",
        queEvalua:
            "Evolución profesional: % de egresados con mejora de cargo o rango salarial respecto a contratos anteriores con la misma empresa.",
        fuentes:
            "Contratos históricos del egresado, comparando nivel_cargo y rango_salarial entre contratos consecutivos con la misma empresa.",
        acreditacion:
            "Aporta al Módulo 1 y Módulo 4 CNA — calidad de inserción e impacto profesional.",
        interpretacion:
            "Un % alto de evolución positiva indica crecimiento profesional; la ausencia de ascensos puede reflejar techos en ciertos sectores o carreras.",
    },
};

export function getModuloInfo(moduloId: string): CNAInfoContent {
    return (
        CNA_MODULO_INFO[moduloId] ?? {
            titulo: moduloId,
            queEvalua: "Indicadores estadísticos del módulo CNA.",
            fuentes: "Datos operativos del sistema de egresados.",
            acreditacion: "Apoya procesos de autoevaluación y acreditación CNA.",
            interpretacion: "Consulte el valor actual y compárelo con las metas institucionales.",
        }
    );
}
