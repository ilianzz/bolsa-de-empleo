package use_cases

import (
	"errors"
	"strings"

	"s3-insight/internal/application/ports"
)

type OptimizeVacancy struct {
	engine ports.VacancyOptimizer
}

func NewOptimizeVacancy(engine ports.VacancyOptimizer) (*OptimizeVacancy, error) {
	if engine == nil {
		return nil, errors.New("el motor de optimización es obligatorio")
	}
	return &OptimizeVacancy{engine: engine}, nil
}

func (u *OptimizeVacancy) Execute(title, description, requirements, functions string) (map[string]interface{}, error) {
	title = strings.TrimSpace(title)
	description = strings.TrimSpace(description)
	requirements = strings.TrimSpace(requirements)
	functions = strings.TrimSpace(functions)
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
	if err := validateLength("requisitos", requirements, MaxDescriptionLength); err != nil {
		return nil, err
	}
	if err := validateLength("funciones", functions, MaxDescriptionLength); err != nil {
		return nil, err
	}
	return u.engine.OptimizarVacante(title, description, requirements, functions), nil
}
