package domain

// CNA domain – mirror backend/app/services/estadisticas/service.py

type DashboardStats struct {
	TotalEgresados          int     `json:"total_egresados"`
	TotalUnicos             int     `json:"total_unicos"`
	TotalRegistrados        int     `json:"total_registrados"`
	MAURegistrados          int     `json:"mau_registrados"`
	EgresadosEmpleados      int     `json:"egresados_empleados"`
	TasaEmpleabilidad       float64 `json:"tasa_empleabilidad"`
	TotalEmpresas           int     `json:"total_empresas"`
	EmpresasPendientes      int     `json:"empresas_pendientes"`
	TotalConvocatorias      int     `json:"total_convocatorias"`
	TotalVacantes           int     `json:"total_vacantes"`
	ConvocatoriasActivas    int     `json:"convocatorias_activas"`
	ConvocatoriasPendientes int     `json:"convocatorias_pendientes"`
	TotalPostulaciones      int     `json:"total_postulaciones"`
	PostulacionesMesActual  int     `json:"postulaciones_mes_actual"`
}

type IndicadoresCNA struct {
	TotalEgresados           int                     `json:"total_egresados"`
	EmpleabilidadPorPrograma []EmpleabilidadPrograma `json:"empleabilidad_por_programa"`
	FormacionContinua        FormacionContinua       `json:"formacion_continua"`
	DistribucionSalarial     []DistribucionSalarial  `json:"distribucion_salarial"`
	Scope                    string                  `json:"scope"`
}

type EmpleabilidadPrograma struct {
	Programa  string  `json:"programa"`
	Nivel     string  `json:"nivel"`
	Total     int     `json:"total"`
	Empleados int     `json:"empleados"`
	Tasa      float64 `json:"tasa"`
}

type FormacionContinua struct {
	TotalConPosgrado int     `json:"total_con_posgrado"`
	Porcentaje       float64 `json:"porcentaje"`
}

type DistribucionSalarial struct {
	Rango    string `json:"rango"`
	Cantidad int    `json:"cantidad"`
}

type DistribucionConteo struct {
	Sector string `json:"sector,omitempty"`
	Rango  string `json:"rango,omitempty"`
	Ciudad string `json:"ciudad,omitempty"`
	Tipo   string `json:"tipo,omitempty"`
	Nivel  string `json:"nivel,omitempty"`
	Total  int    `json:"total"`
}

type DistribucionPorcentaje struct {
	Tipo       string  `json:"tipo,omitempty"`
	Nivel      string  `json:"nivel,omitempty"`
	Total      int     `json:"total"`
	Porcentaje float64 `json:"porcentaje"`
}

type SeguimientoEgresadosCNA struct {
	TotalEgresados               int                      `json:"total_egresados"`
	ConVinculacionRegistrada     int                      `json:"con_vinculacion_registrada"`
	PorcentajeVinculacion        float64                  `json:"porcentaje_vinculacion"`
	PromedioPrimerEmpleoDias     *float64                 `json:"promedio_primer_empleo_dias,omitempty"`
	MedianaPrimerEmpleoDias      *float64                 `json:"mediana_primer_empleo_dias,omitempty"`
	TotalEgresadosConExperiencia int                      `json:"total_egresados_con_experiencia"`
	PorcentajeRelacionEstudios   float64                  `json:"porcentaje_relacion_estudios"`
	ConMovilidadLaboral          int                      `json:"con_movilidad_laboral"`
	PorcentajeMovilidad          float64                  `json:"porcentaje_movilidad"`
	TotalEgresadosConCarrera     int                      `json:"total_egresados_con_carrera"`
	DistribucionSectores         []DistribucionConteo     `json:"distribucion_sectores"`
	DistribucionSalarios         []DistribucionSalarial   `json:"distribucion_salarios"`
	DistribucionGeografica       []DistribucionConteo     `json:"distribucion_geografica"`
	DistribucionTiposVinculacion []DistribucionPorcentaje `json:"distribucion_tipos_vinculacion"`
	DistribucionNivelesCargo     []DistribucionPorcentaje `json:"distribucion_niveles_cargo"`
	EmprendimientosTotal         int                      `json:"emprendimientos_total"`
	EgresadosEmprendedores       int                      `json:"egresados_emprendedores"`
	PorcentajeEmprendimiento     float64                  `json:"porcentaje_emprendimiento"`
	ParticipacionTotal           int                      `json:"participacion_total"`
	EgresadosParticipantes       int                      `json:"egresados_participantes"`
	PorcentajeParticipacion      float64                  `json:"porcentaje_participacion"`
	LogrosTotal                  int                      `json:"logros_total"`
	EgresadosReconocidos         int                      `json:"egresados_reconocidos"`
	PorcentajeLogros             float64                  `json:"porcentaje_logros"`
	PertinenciaTotalRespuestas   int                      `json:"pertinencia_total_respuestas"`
	SatisfaccionGeneralPromedio  *float64                 `json:"satisfaccion_general_promedio"`
	PertinenciaPromedio          *float64                 `json:"pertinencia_promedio"`
	EgresadosConPostulacion      int                      `json:"egresados_con_postulacion"`
	PorcentajePostulacion        float64                  `json:"porcentaje_postulacion"`
	TotalPostulaciones           int                      `json:"total_postulaciones"`
	Scope                        string                   `json:"scope"`
}
