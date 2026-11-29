package use_cases

import (
	"context"
	"errors"
	"strings"

	"s3-insight/internal/application/ports"
	"s3-insight/internal/domain"
)

type AnalyzeVacancy struct {
	engine ports.AnalysisEngine
}

func NewAnalyzeVacancy(engine ports.AnalysisEngine) (*AnalyzeVacancy, error) {
	if engine == nil {
		return nil, errors.New("el motor de análisis es obligatorio")
	}
	return &AnalyzeVacancy{engine: engine}, nil
}

func (u *AnalyzeVacancy) Execute(ctx context.Context, title, description string) (*domain.AnalisisResult, error) {
	title = strings.TrimSpace(title)
	description = strings.TrimSpace(description)
	if title == "" {
		return nil, ports.ErrMissingTitle
	}
	if description == "" {
		return nil, ports.ErrMissingDescription
	}
	if err := validateLength("título", title, MaxTitleLength); err != nil {
		return nil, err
	}
	if err := validateLength("descripción", description, MaxDescriptionLength); err != nil {
		return nil, err
	}
	return u.engine.Analizar(ctx, title, description)
}
