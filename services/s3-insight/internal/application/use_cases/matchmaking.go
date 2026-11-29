package use_cases

import (
	"context"
	"errors"
	"strings"

	"s3-insight/internal/application/ports"
	"s3-insight/internal/domain"
)

type CalculateMatchmaking struct {
	engine ports.MatchmakingEngine
}

func NewCalculateMatchmaking(engine ports.MatchmakingEngine) (*CalculateMatchmaking, error) {
	if engine == nil {
		return nil, errors.New("el motor de matchmaking es obligatorio")
	}
	return &CalculateMatchmaking{engine: engine}, nil
}

func (u *CalculateMatchmaking) Execute(ctx context.Context, skills []string) (float64, error) {
	return u.engine.Matchmaking(ctx, cleanSkills(skills))
}

func (u *CalculateMatchmaking) ExecuteComplete(ctx context.Context, profile, title, description, requirements string) (*domain.MatchResult, error) {
	profile = strings.TrimSpace(profile)
	title = strings.TrimSpace(title)
	description = strings.TrimSpace(description)
	requirements = strings.TrimSpace(requirements)
	if profile == "" {
		return nil, ports.ErrMissingProfile
	}
	if title == "" {
		return nil, ports.ErrMissingTitle
	}
	if err := validateLength("perfil", profile, MaxProfileLength); err != nil {
		return nil, err
	}
	if err := validateLength("título", title, MaxTitleLength); err != nil {
		return nil, err
	}
	if err := validateLength("descripción", description, MaxDescriptionLength); err != nil {
		return nil, err
	}
	if err := validateLength("requisitos", requirements, MaxDescriptionLength); err != nil {
		return nil, err
	}
	return u.engine.MatchmakingCompleto(ctx, profile, title, description, requirements)
}
