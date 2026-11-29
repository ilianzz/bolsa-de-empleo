package ports

import (
	"errors"
	"fmt"
)

var (
	ErrMissingTitle       = errors.New("el título es obligatorio")
	ErrMissingDescription = errors.New("la descripción es obligatoria")
	ErrMissingProfile     = errors.New("el perfil del egresado es obligatorio")
)

type ValidationError struct {
	message string
}

func (e *ValidationError) Error() string {
	return e.message
}

func NewValidationError(field string, max int) error {
	return &ValidationError{message: fmt.Sprintf("%s excede el máximo permitido de %d bytes", field, max)}
}

func IsValidationError(err error) bool {
	var validationErr *ValidationError
	return errors.As(err, &validationErr) ||
		errors.Is(err, ErrMissingTitle) ||
		errors.Is(err, ErrMissingDescription) ||
		errors.Is(err, ErrMissingProfile)
}
