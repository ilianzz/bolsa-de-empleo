package application

import (
	"context"
	"errors"
	"time"

	"s3-insight/internal/application/ports"
	"s3-insight/internal/application/use_cases"
	"s3-insight/internal/domain"
)

var (
	ErrMissingTitle       = ports.ErrMissingTitle
	ErrMissingDescription = ports.ErrMissingDescription
	ErrMissingProfile     = ports.ErrMissingProfile
)

const (
	maxTitleLength       = use_cases.MaxTitleLength
	maxDescriptionLength = use_cases.MaxDescriptionLength
	maxProfileLength     = use_cases.MaxProfileLength
)

// InsightUseCases keeps the HTTP-facing application contract while delegating
// each operation to its dedicated use case.
type InsightUseCases struct {
	analysis     *use_cases.AnalyzeVacancy
	matchmaking  *use_cases.CalculateMatchmaking
	optimization *use_cases.OptimizeVacancy
	analytics    *use_cases.ReadAnalytics
}

var _ ports.InsightUseCases = (*InsightUseCases)(nil)

func IsValidationError(err error) bool {
	return ports.IsValidationError(err)
}

func NewInsightUseCases(engine ports.InsightEngine) (*InsightUseCases, error) {
	if engine == nil {
		return nil, errors.New("el motor de insight es obligatorio")
	}
	analysis, err := use_cases.NewAnalyzeVacancy(engine)
	if err != nil {
		return nil, err
	}
	matchmaking, err := use_cases.NewCalculateMatchmaking(engine)
	if err != nil {
		return nil, err
	}
	optimization, err := use_cases.NewOptimizeVacancy(engine)
	if err != nil {
		return nil, err
	}
	analytics, err := use_cases.NewReadAnalytics(engine)
	if err != nil {
		return nil, err
	}
	return &InsightUseCases{
		analysis: analysis, matchmaking: matchmaking,
		optimization: optimization, analytics: analytics,
	}, nil
}

func (u *InsightUseCases) AnalizarConvocatoria(ctx context.Context, title, description string) (*domain.AnalisisResult, error) {
	return u.analysis.Execute(ctx, title, description)
}

func (u *InsightUseCases) CalcularMatchmaking(ctx context.Context, skills []string) (float64, error) {
	return u.matchmaking.Execute(ctx, skills)
}

func (u *InsightUseCases) CalcularMatchmakingCompleto(ctx context.Context, profile, title, description, requirements string) (*domain.MatchResult, error) {
	return u.matchmaking.ExecuteComplete(ctx, profile, title, description, requirements)
}

func (u *InsightUseCases) OptimizarConvocatoria(title, description, requirements, functions string) (map[string]interface{}, error) {
	return u.optimization.Execute(title, description, requirements, functions)
}

func (u *InsightUseCases) ObtenerDashboard(ctx context.Context) *domain.DashboardStats {
	return u.analytics.Dashboard(ctx)
}

func (u *InsightUseCases) ObtenerIndicadoresCNA(ctx context.Context, scope string) *domain.IndicadoresCNA {
	return u.analytics.CNAIndicators(ctx, scope)
}

func (u *InsightUseCases) ObtenerSeguimientoEgresados(ctx context.Context, start, end *time.Time) (*domain.SeguimientoEgresadosCNA, error) {
	return u.analytics.GraduateFollowUp(ctx, start, end)
}

func (u *InsightUseCases) ObtenerGraficas(ctx context.Context) map[string]interface{} {
	return u.analytics.Charts(ctx)
}

func (u *InsightUseCases) ObtenerResumen(ctx context.Context) map[string]interface{} {
	return u.analytics.Summary(ctx)
}
