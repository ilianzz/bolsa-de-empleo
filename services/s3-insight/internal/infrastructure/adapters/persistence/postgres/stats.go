package postgres

// StatsStore Fase 6 – lecturas reales Postgres (tablas SSOT S1) para S3.
// Si Postgres no responde, los callers usan mock (fallback).
import (
	"context"
	"database/sql"
	"fmt"
	"math"
	"os"
	"time"

	_ "github.com/lib/pq"
	"s3-insight/internal/domain"
)

type StatsStore struct {
	db *sql.DB
}

type countRow struct {
	label string
	count int
}

func NewStatsStoreFromEnv() (*StatsStore, error) {
	dsn := os.Getenv("POSTGRES_URL")
	if dsn == "" {
		dsn = "postgres://egresados:egresados_secret@postgres:5432/egresados_hex?sslmode=disable"
	}
	db, err := sql.Open("postgres", dsn)
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(5)
	db.SetConnMaxLifetime(5 * time.Minute)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	if err := db.PingContext(ctx); err != nil {
		db.Close()
		return nil, err
	}
	return &StatsStore{db: db}, nil
}

func (s *StatsStore) Close() {
	if s.db != nil {
		s.db.Close()
	}
}

func (s *StatsStore) oneInt(ctx context.Context, query string, args ...interface{}) int {
	var n int
	ctx2, cancel := context.WithTimeout(ctx, 8*time.Second)
	defer cancel()
	if err := s.db.QueryRowContext(ctx2, query, args...).Scan(&n); err != nil {
		return 0
	}
	return n
}

func (s *StatsStore) Dashboard(ctx context.Context) *domain.DashboardStats {
	totalEg := s.oneInt(ctx, `SELECT COUNT(*) FROM egresados WHERE is_deleted = false`)
	empleados := s.oneInt(ctx, `SELECT COUNT(DISTINCT egresado_id) FROM experiencias_laborales WHERE is_active = true AND (fecha_fin IS NULL OR fecha_fin > NOW())`)
	tasa := 0.0
	if totalEg > 0 {
		tasa = float64(empleados) * 100.0 / float64(totalEg)
	}
	return &domain.DashboardStats{
		TotalEgresados:          totalEg,
		TotalUnicos:             s.oneInt(ctx, `SELECT COUNT(DISTINCT numero_documento) FROM egresados WHERE is_deleted = false`),
		TotalRegistrados:        s.oneInt(ctx, `SELECT COUNT(*) FROM users WHERE is_deleted = false`),
		MAURegistrados:          s.oneInt(ctx, `SELECT COUNT(*) FROM users WHERE last_login >= date_trunc('month', NOW())`),
		EgresadosEmpleados:      empleados,
		TasaEmpleabilidad:       tasa,
		TotalEmpresas:           s.oneInt(ctx, `SELECT COUNT(*) FROM empresas WHERE is_deleted = false`),
		EmpresasPendientes:      s.oneInt(ctx, `SELECT COUNT(*) FROM empresas WHERE estado = 'pendiente' AND is_deleted = false`),
		TotalConvocatorias:      s.oneInt(ctx, `SELECT COUNT(*) FROM convocatorias WHERE is_deleted = false`),
		TotalVacantes:           s.oneInt(ctx, `SELECT COALESCE(SUM(vacantes), 0) FROM convocatorias WHERE is_deleted = false`),
		ConvocatoriasActivas:    s.oneInt(ctx, `SELECT COUNT(*) FROM convocatorias WHERE estado = 'aprobada' AND is_deleted = false`),
		ConvocatoriasPendientes: s.oneInt(ctx, `SELECT COUNT(*) FROM convocatorias WHERE estado = 'pendiente' AND is_deleted = false`),
		TotalPostulaciones:      s.oneInt(ctx, `SELECT COUNT(*) FROM postulaciones`),
		PostulacionesMesActual:  s.oneInt(ctx, `SELECT COUNT(*) FROM postulaciones WHERE created_at >= date_trunc('month', NOW())`),
	}
}

func (s *StatsStore) Indicadores(ctx context.Context, scope string) *domain.IndicadoresCNA {
	totalEg := s.oneInt(ctx, `SELECT COUNT(*) FROM egresados WHERE is_deleted = false`)
	progs := []domain.EmpleabilidadPrograma{}
	ctx2, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()
	rows, err := s.db.QueryContext(ctx2, `
		SELECT c.nombre, c.nivel, COUNT(DISTINCT ec.egresado_id) AS total,
		       COUNT(DISTINCT CASE WHEN ex.egresado_id IS NOT NULL THEN ec.egresado_id END) AS empleados
		FROM carreras c
		JOIN egresados_carreras ec ON ec.carrera_id = c.id
		LEFT JOIN (SELECT DISTINCT egresado_id FROM experiencias_laborales
		           WHERE is_active = true AND (fecha_fin IS NULL OR fecha_fin > NOW())) ex
		       ON ex.egresado_id = ec.egresado_id
		GROUP BY c.nombre, c.nivel
		ORDER BY total DESC
		LIMIT 12`)
	if err == nil {
		defer rows.Close()
		for rows.Next() {
			var p domain.EmpleabilidadPrograma
			if err := rows.Scan(&p.Programa, &p.Nivel, &p.Total, &p.Empleados); err == nil {
				if p.Total > 0 {
					p.Tasa = float64(p.Empleados) * 100.0 / float64(p.Total)
				}
				progs = append(progs, p)
			}
		}
	}
	sal := []domain.DistribucionSalarial{}
	rows2, err := s.db.QueryContext(ctx2, `
		SELECT COALESCE(NULLIF(rango_salarial,''), 'Sin dato') AS rango, COUNT(*) AS n
		FROM experiencias_laborales WHERE is_active = true
		GROUP BY 1 ORDER BY n DESC LIMIT 8`)
	if err == nil {
		defer rows2.Close()
		for rows2.Next() {
			var d domain.DistribucionSalarial
			if err := rows2.Scan(&d.Rango, &d.Cantidad); err == nil {
				sal = append(sal, d)
			}
		}
	}
	return &domain.IndicadoresCNA{
		TotalEgresados:           totalEg,
		EmpleabilidadPorPrograma: progs,
		FormacionContinua:        domain.FormacionContinua{TotalConPosgrado: 0, Porcentaje: 0},
		DistribucionSalarial:     sal,
		Scope:                    scope,
	}
}

func (s *StatsStore) SeguimientoEgresados(ctx context.Context, start, end *time.Time) (*domain.SeguimientoEgresadosCNA, error) {
	dateArgs := []interface{}{start, end}
	cohort := `
		WITH cohort AS (
			SELECT id FROM egresados
			WHERE is_deleted = false
			  AND ($1::date IS NULL OR fecha_graduacion >= $1::date)
			  AND ($2::date IS NULL OR fecha_graduacion <= $2::date)
		)`
	activeExperiences := cohort + `,
		active_experiences AS (
			SELECT experience.*
			FROM experiencias_laborales experience
			JOIN cohort graduate ON graduate.id = experience.egresado_id
			WHERE experience.is_active = true
			  AND ($1::date IS NULL OR experience.fecha_inicio::date >= $1::date)
			  AND ($2::date IS NULL OR experience.fecha_inicio::date <= $2::date)
		)`

	result := &domain.SeguimientoEgresadosCNA{
		DistribucionSectores:         []domain.DistribucionConteo{},
		DistribucionSalarios:         []domain.DistribucionSalarial{},
		DistribucionGeografica:       []domain.DistribucionConteo{},
		DistribucionTiposVinculacion: []domain.DistribucionPorcentaje{},
		DistribucionNivelesCargo:     []domain.DistribucionPorcentaje{},
		Scope:                        "todo",
	}
	if start != nil || end != nil {
		result.Scope = "periodo"
	}

	if err := s.queryRow(ctx, cohort+` SELECT COUNT(*) FROM cohort`, dateArgs, &result.TotalEgresados); err != nil {
		return nil, fmt.Errorf("count graduates for CNA tracking: %w", err)
	}

	var linked, mobile, experienceCount, relatedCount int
	metricsQuery := activeExperiences + `,
		employers_by_graduate AS (
			SELECT egresado_id, COUNT(DISTINCT empresa) AS employer_count
			FROM active_experiences
			GROUP BY egresado_id
		)
		SELECT
			(SELECT COUNT(*) FROM employers_by_graduate),
			(SELECT COUNT(*) FROM employers_by_graduate WHERE employer_count > 1),
			(SELECT COUNT(*) FROM active_experiences),
			(SELECT COUNT(*) FROM active_experiences WHERE relacion_estudios = true)`
	if err := s.queryRow(ctx, metricsQuery, dateArgs, &linked, &mobile, &experienceCount, &relatedCount); err != nil {
		return nil, fmt.Errorf("aggregate CNA work history: %w", err)
	}
	result.ConVinculacionRegistrada = linked
	result.TotalEgresadosConExperiencia = linked
	result.PorcentajeVinculacion = percent(linked, result.TotalEgresados)
	result.ConMovilidadLaboral = mobile
	result.PorcentajeMovilidad = percent(mobile, linked)
	if experienceCount > 0 {
		result.PorcentajeRelacionEstudios = percent(relatedCount, experienceCount)
	}

	firstEmploymentQuery := cohort + `,
		first_employment AS (
			SELECT graduate.id,
				(SELECT COALESCE(
					MIN(experience.fecha_inicio) FILTER (WHERE experience.es_primer_empleo = true),
					MIN(experience.fecha_inicio)
				)
				FROM experiencias_laborales experience
				WHERE experience.egresado_id = graduate.id AND experience.is_active = true
				) AS started_at,
				(SELECT graduate_row.fecha_graduacion
				 FROM egresados graduate_row WHERE graduate_row.id = graduate.id
				) AS graduated_at
			FROM cohort graduate
		),
		first_employment_delays AS (
			SELECT (started_at::date - graduated_at)::double precision AS days
			FROM first_employment
			WHERE started_at IS NOT NULL AND graduated_at IS NOT NULL
			  AND started_at::date >= graduated_at
		)
		SELECT AVG(days), percentile_cont(0.5) WITHIN GROUP (ORDER BY days)
		FROM first_employment_delays`
	var averageDelay, medianDelay sql.NullFloat64
	if err := s.queryRow(ctx, firstEmploymentQuery, dateArgs, &averageDelay, &medianDelay); err != nil {
		return nil, fmt.Errorf("aggregate time to first employment: %w", err)
	}
	result.PromedioPrimerEmpleoDias = nullFloatPointer(averageDelay)
	result.MedianaPrimerEmpleoDias = nullFloatPointer(medianDelay)

	sectorRows, err := s.queryCountRows(ctx, activeExperiences+`
		SELECT COALESCE(NULLIF(BTRIM(sector), ''), 'Sin dato'), COUNT(*)
		FROM active_experiences GROUP BY 1 ORDER BY 2 DESC, 1`, dateArgs...)
	if err != nil {
		return nil, fmt.Errorf("aggregate CNA employment sectors: %w", err)
	}
	for _, row := range sectorRows {
		result.DistribucionSectores = append(result.DistribucionSectores, domain.DistribucionConteo{
			Sector: row.label, Total: row.count,
		})
	}

	salaryRows, err := s.queryCountRows(ctx, activeExperiences+`
		SELECT COALESCE(NULLIF(BTRIM(rango_salarial), ''), 'Sin dato'), COUNT(*)
		FROM active_experiences GROUP BY 1 ORDER BY 2 DESC, 1`, dateArgs...)
	if err != nil {
		return nil, fmt.Errorf("aggregate CNA salary ranges: %w", err)
	}
	for _, row := range salaryRows {
		result.DistribucionSalarios = append(result.DistribucionSalarios, domain.DistribucionSalarial{
			Rango: row.label, Cantidad: row.count,
		})
	}

	geographyRows, err := s.queryCountRows(ctx, activeExperiences+`
		SELECT COALESCE(NULLIF(BTRIM(graduate.ciudad), ''), 'Sin dato'), COUNT(DISTINCT graduate.id)
		FROM cohort
		JOIN egresados graduate ON graduate.id = cohort.id
		JOIN active_experiences experience ON experience.egresado_id = graduate.id
		GROUP BY 1 ORDER BY 2 DESC, 1`, dateArgs...)
	if err != nil {
		return nil, fmt.Errorf("aggregate CNA graduate geography: %w", err)
	}
	for _, row := range geographyRows {
		result.DistribucionGeografica = append(result.DistribucionGeografica, domain.DistribucionConteo{
			Ciudad: row.label, Total: row.count,
		})
	}

	linkageRows, err := s.queryCountRows(ctx, activeExperiences+`
		SELECT COALESCE(NULLIF(BTRIM(tipo_vinculacion), ''), 'Sin dato'), COUNT(*)
		FROM active_experiences GROUP BY 1 ORDER BY 2 DESC, 1`, dateArgs...)
	if err != nil {
		return nil, fmt.Errorf("aggregate CNA linkage types: %w", err)
	}
	result.DistribucionTiposVinculacion = percentages(linkageRows, "tipo")

	levelRows, err := s.queryCountRows(ctx, activeExperiences+`
		SELECT COALESCE(NULLIF(BTRIM(nivel_cargo), ''), 'Sin dato'), COUNT(*)
		FROM active_experiences GROUP BY 1 ORDER BY 2 DESC, 1`, dateArgs...)
	if err != nil {
		return nil, fmt.Errorf("aggregate CNA job levels: %w", err)
	}
	result.DistribucionNivelesCargo = percentages(levelRows, "nivel")

	extraMetricsQuery := cohort + `
		SELECT
			(SELECT COUNT(*) FROM emprendimientos business
			 JOIN cohort graduate ON graduate.id = business.egresado_id
			 WHERE business.is_active = true
			   AND ($1::date IS NULL OR business.fecha_creacion::date >= $1::date)
			   AND ($2::date IS NULL OR business.fecha_creacion::date <= $2::date)),
			(SELECT COUNT(DISTINCT business.egresado_id) FROM emprendimientos business
			 JOIN cohort graduate ON graduate.id = business.egresado_id
			 WHERE business.is_active = true
			   AND ($1::date IS NULL OR business.fecha_creacion::date >= $1::date)
			   AND ($2::date IS NULL OR business.fecha_creacion::date <= $2::date)),
			(SELECT COUNT(*) FROM participacion_institucional participation
			 JOIN cohort graduate ON graduate.id = participation.egresado_id
			 WHERE participation.is_active = true
			   AND ($1::date IS NULL OR participation.fecha_inicio::date >= $1::date)
			   AND ($2::date IS NULL OR participation.fecha_inicio::date <= $2::date)),
			(SELECT COUNT(DISTINCT participation.egresado_id) FROM participacion_institucional participation
			 JOIN cohort graduate ON graduate.id = participation.egresado_id
			 WHERE participation.is_active = true
			   AND ($1::date IS NULL OR participation.fecha_inicio::date >= $1::date)
			   AND ($2::date IS NULL OR participation.fecha_inicio::date <= $2::date)),
			(SELECT COUNT(*) FROM logros_profesionales achievement
			 JOIN cohort graduate ON graduate.id = achievement.egresado_id
			 WHERE achievement.is_active = true
			   AND ($1::date IS NULL OR achievement.fecha::date >= $1::date)
			   AND ($2::date IS NULL OR achievement.fecha::date <= $2::date)),
			(SELECT COUNT(DISTINCT achievement.egresado_id) FROM logros_profesionales achievement
			 JOIN cohort graduate ON graduate.id = achievement.egresado_id
			 WHERE achievement.is_active = true
			   AND ($1::date IS NULL OR achievement.fecha::date >= $1::date)
			   AND ($2::date IS NULL OR achievement.fecha::date <= $2::date)),
			(SELECT COUNT(DISTINCT career.egresado_id) FROM egresados_carreras career
			 JOIN cohort graduate ON graduate.id = career.egresado_id)`
	if err := s.queryRow(ctx, extraMetricsQuery, dateArgs,
		&result.EmprendimientosTotal,
		&result.EgresadosEmprendedores,
		&result.ParticipacionTotal,
		&result.EgresadosParticipantes,
		&result.LogrosTotal,
		&result.EgresadosReconocidos,
		&result.TotalEgresadosConCarrera,
	); err != nil {
		return nil, fmt.Errorf("aggregate CNA graduate outcomes: %w", err)
	}
	result.PorcentajeEmprendimiento = percent(result.EgresadosEmprendedores, result.TotalEgresados)
	result.PorcentajeParticipacion = percent(result.EgresadosParticipantes, result.TotalEgresados)
	result.PorcentajeLogros = percent(result.EgresadosReconocidos, result.TotalEgresados)

	surveyQuery := cohort + `
		SELECT COUNT(*), AVG(satisfaccion_general), AVG(nivel_pertinencia)
		FROM encuestas_pertinencia survey
		JOIN cohort graduate ON graduate.id = survey.egresado_id
		WHERE ($1::date IS NULL OR survey.fecha_respuesta::date >= $1::date)
		  AND ($2::date IS NULL OR survey.fecha_respuesta::date <= $2::date)`
	var satisfaction, pertinence sql.NullFloat64
	if err := s.queryRow(ctx, surveyQuery, dateArgs,
		&result.PertinenciaTotalRespuestas, &satisfaction, &pertinence,
	); err != nil {
		return nil, fmt.Errorf("aggregate CNA pertinence surveys: %w", err)
	}
	result.SatisfaccionGeneralPromedio = nullFloatPointer(satisfaction)
	result.PertinenciaPromedio = nullFloatPointer(pertinence)

	postulationQuery := cohort + `
		SELECT COUNT(DISTINCT application.egresado_id), COUNT(*)
		FROM postulaciones application
		JOIN cohort graduate ON graduate.id = application.egresado_id
		WHERE ($1::date IS NULL OR application.created_at::date >= $1::date)
		  AND ($2::date IS NULL OR application.created_at::date <= $2::date)`
	if err := s.queryRow(ctx, postulationQuery, dateArgs,
		&result.EgresadosConPostulacion, &result.TotalPostulaciones,
	); err != nil {
		return nil, fmt.Errorf("aggregate CNA applications: %w", err)
	}
	result.PorcentajePostulacion = percent(result.EgresadosConPostulacion, result.TotalEgresados)

	return result, nil
}

func (s *StatsStore) queryRow(ctx context.Context, query string, args []interface{}, destinations ...interface{}) error {
	queryCtx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()
	return s.db.QueryRowContext(queryCtx, query, args...).Scan(destinations...)
}

func (s *StatsStore) queryCountRows(ctx context.Context, query string, args ...interface{}) ([]countRow, error) {
	queryCtx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()
	rows, err := s.db.QueryContext(queryCtx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	results := make([]countRow, 0)
	for rows.Next() {
		var row countRow
		if err := rows.Scan(&row.label, &row.count); err != nil {
			return nil, err
		}
		results = append(results, row)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return results, nil
}

func percent(part, total int) float64 {
	if total == 0 {
		return 0
	}
	return math.Round(float64(part)*10000/float64(total)) / 100
}

func percentages(rows []countRow, labelField string) []domain.DistribucionPorcentaje {
	total := 0
	for _, row := range rows {
		total += row.count
	}
	result := make([]domain.DistribucionPorcentaje, 0, len(rows))
	for _, row := range rows {
		item := domain.DistribucionPorcentaje{Total: row.count, Porcentaje: percent(row.count, total)}
		if labelField == "nivel" {
			item.Nivel = row.label
		} else {
			item.Tipo = row.label
		}
		result = append(result, item)
	}
	return result
}

func nullFloatPointer(value sql.NullFloat64) *float64 {
	if !value.Valid {
		return nil
	}
	return &value.Float64
}

// Graficas Fase 6 – datasets del dashboard admin (sectores, aliadas, mensual, modalidad).
func (s *StatsStore) Graficas(ctx context.Context) map[string]interface{} {
	ctx2, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()
	out := map[string]interface{}{}

	// Sectores con empleados
	type sec struct {
		Sector         string  `json:"sector"`
		TotalEmpleados int     `json:"total_empleados"`
		Porcentaje     float64 `json:"porcentaje"`
	}
	secs := []sec{}
	totalSec := 0
	rows, err := s.db.QueryContext(ctx2, `
		SELECT COALESCE(NULLIF(sector,''), 'Sin dato') AS sector,
		       COUNT(DISTINCT egresado_id) AS n
		FROM experiencias_laborales WHERE is_active = true
		GROUP BY 1 ORDER BY n DESC LIMIT 10`)
	if err == nil {
		defer rows.Close()
		for rows.Next() {
			var r sec
			if err := rows.Scan(&r.Sector, &r.TotalEmpleados); err == nil {
				secs = append(secs, r)
				totalSec += r.TotalEmpleados
			}
		}
	}
	for i := range secs {
		if totalSec > 0 {
			secs[i].Porcentaje = float64(secs[i].TotalEmpleados) * 100.0 / float64(totalSec)
		}
	}
	out["sectores"] = secs

	// Empresas aliadas por contrataciones
	type ali struct {
		Empresa          string `json:"empresa"`
		TotalContratados int    `json:"total_contratados"`
		Sector           string `json:"sector,omitempty"`
	}
	alis := []ali{}
	rows2, err := s.db.QueryContext(ctx2, `
		SELECT e.razon_social, COALESCE(e.sector,''), COUNT(c.id) AS n
		FROM contratos c JOIN empresas e ON e.id = c.empresa_id
		GROUP BY e.razon_social, e.sector ORDER BY n DESC LIMIT 10`)
	if err == nil {
		defer rows2.Close()
		for rows2.Next() {
			var a ali
			if err := rows2.Scan(&a.Empresa, &a.Sector, &a.TotalContratados); err == nil {
				alis = append(alis, a)
			}
		}
	}
	out["empresas_aliadas"] = alis

	// Contrataciones mensuales (últimos 12 meses por fecha_oferta)
	type men struct {
		Mes   string `json:"mes"`
		Total int    `json:"total"`
	}
	mens := []men{}
	rows3, err := s.db.QueryContext(ctx2, `
		SELECT to_char(fecha_oferta, 'YYYY-MM') AS mes, COUNT(*) AS n
		FROM contratos WHERE fecha_oferta >= NOW() - INTERVAL '12 months'
		GROUP BY 1 ORDER BY 1`)
	if err == nil {
		defer rows3.Close()
		for rows3.Next() {
			var m men
			if err := rows3.Scan(&m.Mes, &m.Total); err == nil {
				mens = append(mens, m)
			}
		}
	}
	out["contrataciones_mensuales"] = mens

	// Modalidad de contrato (convocatorias)
	type mod struct {
		Modalidad  string  `json:"modalidad"`
		Total      int     `json:"total"`
		Porcentaje float64 `json:"porcentaje"`
	}
	mods := []mod{}
	totalMod := 0
	rows4, err := s.db.QueryContext(ctx2, `
		SELECT modalidad, COUNT(*) AS n FROM convocatorias
		WHERE is_deleted = false GROUP BY 1 ORDER BY n DESC`)
	if err == nil {
		defer rows4.Close()
		for rows4.Next() {
			var m mod
			if err := rows4.Scan(&m.Modalidad, &m.Total); err == nil {
				mods = append(mods, m)
				totalMod += m.Total
			}
		}
	}
	for i := range mods {
		if totalMod > 0 {
			mods[i].Porcentaje = float64(mods[i].Total) * 100.0 / float64(totalMod)
		}
	}
	out["modalidad_contrato"] = mods
	return out
}
