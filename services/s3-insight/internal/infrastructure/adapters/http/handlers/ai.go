package handlers

import (
	"context"
	"log"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"

	"s3-insight/internal/application/ports"
)

type analizarReq struct {
	ConvocatoriaID string `json:"convocatoria_id" binding:"required"`
	Titulo         string `json:"titulo" binding:"required"`
	Descripcion    string `json:"descripcion" binding:"required"`
	Requisitos     string `json:"requisitos"`
	Funciones      string `json:"funciones"`
}

func AnalizarHandler(useCases ports.InsightUseCases) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req analizarReq
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusUnprocessableEntity, gin.H{"success": false, "message": err.Error()})
			return
		}
		result, err := useCases.AnalizarConvocatoria(c.Request.Context(), req.Titulo, req.Descripcion)
		if err != nil {
			status := http.StatusInternalServerError
			if ports.IsValidationError(err) {
				status = http.StatusUnprocessableEntity
			}
			c.JSON(status, gin.H{"success": false, "message": err.Error()})
			return
		}
		// Fase 3: publicar convocatoria.analizada para que S1 actualice (ya lo hace worker, pero también sync)
		c.JSON(http.StatusOK, gin.H{"success": true, "data": result})
	}
}

type matchReq struct {
	EgresadoID     string   `json:"egresado_id"`
	ConvocatoriaID string   `json:"convocatoria_id"`
	Habilidades    []string `json:"habilidades"`
	PerfilTexto    string   `json:"perfil_texto"`
	Titulo         string   `json:"titulo"`
	Descripcion    string   `json:"descripcion"`
	Requisitos     string   `json:"requisitos"`
}

func MatchmakingHandler(useCases ports.InsightUseCases) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req matchReq
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusUnprocessableEntity, gin.H{"success": false, "message": err.Error()})
			return
		}
		// Si viene perfil_texto + titulo → matchmaking completo 0-100, si no fallback simple
		if req.PerfilTexto != "" && req.Titulo != "" {
			res, err := useCases.CalcularMatchmakingCompleto(c.Request.Context(), req.PerfilTexto, req.Titulo, req.Descripcion, req.Requisitos)
			if err != nil {
				status := http.StatusInternalServerError
				if ports.IsValidationError(err) {
					status = http.StatusUnprocessableEntity
				}
				c.JSON(status, gin.H{"success": false, "message": err.Error()})
				return
			}
			c.JSON(http.StatusOK, gin.H{"success": true, "data": res})
			return
		}
		score, err := useCases.CalcularMatchmaking(c.Request.Context(), req.Habilidades)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": err.Error()})
			return
		}
		c.JSON(http.StatusOK, gin.H{"success": true, "data": gin.H{"score": score, "nivel": level(score * 100), "analizado_por": "heuristic_simple"}})
	}
}

func OptimizarHandler(useCases ports.InsightUseCases) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req struct {
			Titulo      string `json:"titulo" binding:"required"`
			Descripcion string `json:"descripcion" binding:"required"`
			Requisitos  string `json:"requisitos"`
			Funciones   string `json:"funciones"`
		}
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusUnprocessableEntity, gin.H{"success": false, "message": err.Error()})
			return
		}
		res, err := useCases.OptimizarConvocatoria(req.Titulo, req.Descripcion, req.Requisitos, req.Funciones)
		if err != nil {
			status := http.StatusInternalServerError
			if ports.IsValidationError(err) {
				status = http.StatusUnprocessableEntity
			}
			c.JSON(status, gin.H{"success": false, "message": err.Error()})
			return
		}
		c.JSON(http.StatusOK, gin.H{"success": true, "data": res})
	}
}

func level(s float64) string {
	switch {
	case s >= 80:
		return "alto"
	case s >= 50:
		return "medio"
	default:
		return "bajo"
	}
}

func CNAStatsHandler(useCases ports.InsightUseCases) gin.HandlerFunc {
	return func(c *gin.Context) {
		ind := useCases.ObtenerIndicadoresCNA(c.Request.Context(), c.Query("scope"))
		c.JSON(http.StatusOK, gin.H{"success": true, "data": ind})
	}
}

func SeguimientoEgresadosHandler(useCases ports.InsightUseCases) gin.HandlerFunc {
	return func(c *gin.Context) {
		start, err := parseOptionalDate(c.Query("fecha_inicio"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "fecha_inicio debe usar el formato YYYY-MM-DD"})
			return
		}
		end, err := parseOptionalDate(c.Query("fecha_fin"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "fecha_fin debe usar el formato YYYY-MM-DD"})
			return
		}
		if start != nil && end != nil && start.After(*end) {
			c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "fecha_inicio no puede ser posterior a fecha_fin"})
			return
		}

		ctx, cancel := context.WithTimeout(c.Request.Context(), 45*time.Second)
		defer cancel()
		result, err := useCases.ObtenerSeguimientoEgresados(ctx, start, end)
		if err != nil {
			log.Printf("S3 CNA graduate follow-up query failed: %v", err)
			c.JSON(http.StatusServiceUnavailable, gin.H{
				"success": false,
				"message": "No se pudieron consultar las métricas de seguimiento en PostgreSQL",
			})
			return
		}
		c.JSON(http.StatusOK, gin.H{"success": true, "data": result})
	}
}

func parseOptionalDate(value string) (*time.Time, error) {
	if value == "" {
		return nil, nil
	}
	parsed, err := time.Parse("2006-01-02", value)
	if err != nil {
		return nil, err
	}
	return &parsed, nil
}

func DashboardHandler(useCases ports.InsightUseCases) gin.HandlerFunc {
	return func(c *gin.Context) {
		stats := useCases.ObtenerDashboard(c.Request.Context())
		c.JSON(http.StatusOK, gin.H{"success": true, "data": stats})
	}
}

// DashboardResumenHandler Fase 6 – /stats/dashboard/resumen (admin).
func DashboardResumenHandler(useCases ports.InsightUseCases) gin.HandlerFunc {
	return func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"success": true, "data": useCases.ObtenerResumen(c.Request.Context())})
	}
}

// DashboardGraficasHandler Fase 6 – /stats/dashboard/graficas (admin).
func DashboardGraficasHandler(useCases ports.InsightUseCases) gin.HandlerFunc {
	return func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"success": true, "data": useCases.ObtenerGraficas(c.Request.Context())})
	}
}

// DashboardCNAHandler Fase 6 – /stats/dashboard/cna (admin, alias con filtros fecha).
func DashboardCNAHandler(useCases ports.InsightUseCases) gin.HandlerFunc {
	return func(c *gin.Context) {
		ind := useCases.ObtenerIndicadoresCNA(c.Request.Context(), c.Query("scope"))
		c.JSON(http.StatusOK, gin.H{"success": true, "data": ind})
	}
}

func CNAStatsStub(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data": gin.H{
			"message": "deprecated stub – use /api/v1/insight/stats/cna",
		},
	})
}

func DashboardStub(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data": gin.H{
			"message": "deprecated stub",
		},
	})
}
