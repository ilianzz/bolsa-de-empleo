package use_cases

import (
	"strings"

	"s3-insight/internal/application/ports"
)

const (
	MaxTitleLength       = 500
	MaxDescriptionLength = 50000
	MaxProfileLength     = 50000
)

func validateLength(field, value string, max int) error {
	if len(value) > max {
		return ports.NewValidationError(field, max)
	}
	return nil
}

func cleanSkills(skills []string) []string {
	cleaned := make([]string, 0, len(skills))
	for _, skill := range skills {
		if value := strings.TrimSpace(skill); value != "" {
			cleaned = append(cleaned, value)
		}
	}
	return cleaned
}
