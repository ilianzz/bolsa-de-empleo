package ports

import (
	"context"
	"time"

	"s3-insight/internal/domain"
)

// InsightUseCases es el puerto de entrada usado por los adaptadores HTTP.
type InsightUseCases interface {
	AnalizarConvocatoria(ctx context.Context, titulo, descripcion string) (*domain.AnalisisResult, error)
	CalcularMatchmaking(ctx context.Context, habilidades []string) (float64, error)
	CalcularMatchmakingCompleto(ctx context.Context, perfil, titulo, descripcion, requisitos string) (*domain.MatchResult, error)
	OptimizarConvocatoria(titulo, descripcion, requisitos, funciones string) (map[string]interface{}, error)
	ObtenerDashboard(ctx context.Context) *domain.DashboardStats
	ObtenerIndicadoresCNA(ctx context.Context, scope string) *domain.IndicadoresCNA
	ObtenerSeguimientoEgresados(ctx context.Context, start, end *time.Time) (*domain.SeguimientoEgresadosCNA, error)
	ObtenerGraficas(ctx context.Context) map[string]interface{}
	ObtenerResumen(ctx context.Context) map[string]interface{}
}
