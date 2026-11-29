package ports

import (
	"context"
	"time"

	"s3-insight/internal/domain"
)

// AnalysisEngine ejecuta el análisis de contenido de una convocatoria.
type AnalysisEngine interface {
	Analizar(ctx context.Context, titulo, descripcion string) (*domain.AnalisisResult, error)
}

// MatchmakingEngine calcula compatibilidad entre perfil y vacante.
type MatchmakingEngine interface {
	Matchmaking(ctx context.Context, habilidades []string) (float64, error)
	MatchmakingCompleto(ctx context.Context, perfil, titulo, descripcion, requisitos string) (*domain.MatchResult, error)
}

// VacancyOptimizer genera sugerencias para mejorar una convocatoria.
type VacancyOptimizer interface {
	OptimizarVacante(titulo, descripcion, requisitos, funciones string) map[string]interface{}
}

// AnalyticsReader obtiene las métricas agregadas y datasets del dashboard.
type AnalyticsReader interface {
	GetDashboardStats(ctx context.Context) *domain.DashboardStats
	GetIndicadoresCNA(ctx context.Context, scope string) *domain.IndicadoresCNA
	GetSeguimientoEgresados(ctx context.Context, start, end *time.Time) (*domain.SeguimientoEgresadosCNA, error)
	GetGraficas(ctx context.Context) map[string]interface{}
	GetResumen(ctx context.Context) map[string]interface{}
}

// InsightEngine reúne los puertos de salida que consume la aplicación.
type InsightEngine interface {
	AnalysisEngine
	MatchmakingEngine
	VacancyOptimizer
	AnalyticsReader
}
