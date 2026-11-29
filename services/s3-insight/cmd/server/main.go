package main

import (
	"log"
	"net/http"
	"os"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
	"github.com/prometheus/client_golang/prometheus/promhttp"

	"s3-insight/internal/application"
	"s3-insight/internal/infrastructure/adapters/ai"
	"s3-insight/internal/infrastructure/adapters/http/handlers"
	"s3-insight/internal/infrastructure/adapters/persistence/postgres"
)

func main() {
	_ = godotenv.Load()
	port := os.Getenv("PORT")
	if port == "" {
		port = "8002"
	}
	gin.SetMode(gin.ReleaseMode)
	if os.Getenv("APP_ENV") != "production" {
		gin.SetMode(gin.DebugMode)
	}

	r := gin.New()
	r.Use(gin.Logger(), gin.Recovery())
	r.Use(func(c *gin.Context) {
		c.Header("Access-Control-Allow-Origin", "*")
		c.Header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		c.Header("Access-Control-Allow-Headers", "Authorization, Content-Type")
		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}
		c.Next()
	})

	r.GET("/health", handlers.Health)
	r.GET("/metrics", gin.WrapH(promhttp.Handler()))
	r.GET("/", handlers.Root)
	r.GET("/api/v1/insight/health", handlers.Health)
	r.GET("/api/v1/insight/ready", handlers.Ready)
	r.GET("/api/v1/insight/metrics", gin.WrapH(promhttp.Handler()))

	aiAdapter := ai.NewAIStrategyAdapter()
	useCases, err := application.NewInsightUseCases(aiAdapter)
	if err != nil {
		log.Fatalf("S3 application initialization failed: %v", err)
	}

	// Fase 6: Postgres real para stats/CNA (fallback mock si no conecta)
	if st, err := postgres.NewStatsStoreFromEnv(); err != nil {
		log.Printf("⚠️ S3 stats Postgres no disponible, usando mock: %v", err)
	} else {
		ai.SetStatsStore(st)
		log.Printf("✅ S3 stats Postgres conectado (datos reales)")
		defer st.Close()
	}

	// ── Fase 3: S3 INSIGHT completo ──
	// Análisis IA (heuristic + ollama + groq combiner)
	r.POST("/api/v1/insight/analizar", handlers.AnalizarHandler(useCases))
	r.POST("/api/v1/insight/matchmaking", handlers.MatchmakingHandler(useCases))
	r.POST("/api/v1/insight/optimizar-vacante", handlers.OptimizarHandler(useCases))
	// Alias legacy que S1 usaba para optimizar (empresa/ia)
	r.POST("/api/v1/insight/ia/optimizar-vacante", handlers.OptimizarHandler(useCases))

	// Estadísticas CNA – reales Postgres Fase 6 (fallback mock)
	r.GET("/api/v1/insight/stats", handlers.DashboardHandler(useCases))
	r.GET("/api/v1/insight/stats/", handlers.DashboardHandler(useCases))
	r.GET("/api/v1/insight/stats/cna", handlers.CNAStatsHandler(useCases))
	r.GET("/api/v1/insight/stats/dashboard", handlers.DashboardHandler(useCases))
	r.GET("/api/v1/insight/stats/empleabilidad", handlers.CNAStatsHandler(useCases))
	r.GET("/api/v1/insight/stats/sectores", handlers.DashboardHandler(useCases))
	// Dashboard admin (frontend lib/admin/estadisticas.ts)
	r.GET("/api/v1/insight/stats/dashboard/resumen", handlers.DashboardResumenHandler(useCases))
	r.GET("/api/v1/insight/stats/dashboard/graficas", handlers.DashboardGraficasHandler(useCases))
	r.GET("/api/v1/insight/stats/dashboard/cna", handlers.DashboardCNAHandler(useCases))
	r.GET("/api/v1/insight/admin/cna/seguimiento-egresados", handlers.SeguimientoEgresadosHandler(useCases))
	// Alias para frontend legacy que pide /api/v1/stats/ sin subruta (dashboard fallback)
	r.GET("/api/v1/insight/admin/cna/resultados", handlers.CNAStatsHandler(useCases))
	r.GET("/api/v1/insight/admin/estadisticas", handlers.DashboardHandler(useCases))
	r.GET("/api/v1/insight/admin/rendimiento", handlers.DashboardHandler(useCases))
	r.GET("/api/v1/insight/admin/rendimiento/", handlers.DashboardHandler(useCases))
	// Deprecados fase 0 stubs siguen por compatibilidad
	r.GET("/api/v1/insight/stats/cna-legacy", handlers.CNAStatsStub)
	r.GET("/api/v1/insight/stats/dashboard-legacy", handlers.DashboardStub)

	// ── Reportes Fase 6 reales (Go + gofpdf/excelize) ──
	r.GET("/api/v1/insight/reportes/cna/pdf", handlers.ReportesPDFHandler(useCases))
	r.GET("/api/v1/insight/reportes/cna/excel", handlers.ReportesExcelHandler(useCases))
	// Aliases legacy gateway rewrites
	r.GET("/api/v1/insight/stats/cna/reporte-pdf", handlers.ReportesPDFHandler(useCases))
	r.GET("/api/v1/insight/stats/cna/reporte-excel", handlers.ReportesExcelHandler(useCases))
	// Aliases dashboard admin (frontend estadisticas.ts)
	r.GET("/api/v1/insight/stats/dashboard/cna/reporte-pdf", handlers.ReportesPDFHandler(useCases))
	r.GET("/api/v1/insight/stats/dashboard/cna/reporte-excel", handlers.ReportesExcelHandler(useCases))
	r.GET("/api/v1/insight/stats/dashboard/reporte-pdf", handlers.ReportesPDFHandler(useCases))

	log.Printf("✅ S3 INSIGHT listening on :%s (heuristic/AI, Postgres analytics, optimizar, /metrics)", port)
	if err := r.Run(":" + port); err != nil && err != http.ErrServerClosed {
		log.Fatalf("S3 failed: %v", err)
	}
}
