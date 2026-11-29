package handlers

import (
	"net/http"
	"os"

	"github.com/gin-gonic/gin"
)

func Health(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"status":  "healthy",
		"service": "s3-insight",
		"version": envOr("APP_VERSION", "2.0.0-fase0"),
		"env":     envOr("APP_ENV", "development"),
		"dependencies": gin.H{
			"postgres": "pending",
			"mongo":    "pending",
			"rabbit":   "pending",
			"groq":     boolStr(os.Getenv("GROQ_API_KEY") != ""),
			"ollama":   envOr("OLLAMA_URL", "not_configured"),
		},
	})
}

func Ready(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{"status": "ready", "service": "s3-insight"})
}

func Root(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"app":     envOr("APP_NAME", "S3 INSIGHT – IA & Analítica"),
		"version": envOr("APP_VERSION", "2.0.0-fase0"),
		"status":  "online",
		"service": "s3-insight",
	})
}

func envOr(k, d string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return d
}

func boolStr(b bool) string {
	if b {
		return "configured"
	}
	return "not_configured"
}
