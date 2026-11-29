package use_cases

import (
	"context"
	"errors"
	"strings"
	"time"

	"s3-insight/internal/application/ports"
	"s3-insight/internal/domain"
)

type ReadAnalytics struct {
	reader ports.AnalyticsReader
}

func NewReadAnalytics(reader ports.AnalyticsReader) (*ReadAnalytics, error) {
	if reader == nil {
		return nil, errors.New("el lector de analítica es obligatorio")
	}
	return &ReadAnalytics{reader: reader}, nil
}

func (u *ReadAnalytics) Dashboard(ctx context.Context) *domain.DashboardStats {
	return u.reader.GetDashboardStats(ctx)
}

func (u *ReadAnalytics) CNAIndicators(ctx context.Context, scope string) *domain.IndicadoresCNA {
	scope = strings.TrimSpace(scope)
	if scope == "" {
		scope = "todo"
	}
	return u.reader.GetIndicadoresCNA(ctx, scope)
}

func (u *ReadAnalytics) GraduateFollowUp(ctx context.Context, start, end *time.Time) (*domain.SeguimientoEgresadosCNA, error) {
	return u.reader.GetSeguimientoEgresados(ctx, start, end)
}

func (u *ReadAnalytics) Charts(ctx context.Context) map[string]interface{} {
	return u.reader.GetGraficas(ctx)
}

func (u *ReadAnalytics) Summary(ctx context.Context) map[string]interface{} {
	return u.reader.GetResumen(ctx)
}
