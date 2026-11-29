package domain

import "time"

// Mirror backend/app/services/analysis/types.py

type AnalisisNSFW struct {
	Detectado            bool     `json:"detectado"`
	Score                float64  `json:"score"`
	CategoriasDetectadas []string `json:"categorias_detectadas"`
	PalabrasEncontradas  []string `json:"palabras_encontradas"`
}

type AnalisisScam struct {
	RiesgoDetectado bool     `json:"riesgo_detectado"`
	Score           float64  `json:"score"`
	Senales         []string `json:"senales"`
}

type AnalisisImagen struct {
	Analizado              bool     `json:"analizado"`
	URL                    *string  `json:"url"`
	ContenidoInapropiado   bool     `json:"contenido_inapropiado"`
	ScoreSeguridad         float64  `json:"score_seguridad"`
	Detalles               []string `json:"detalles"`
}

type AnalisisLenguajeManipulador struct {
	Detectado bool     `json:"detectado"`
	Score     float64  `json:"score"`
	Senales   []string `json:"senales"`
}

type CategoriaSugerida struct {
	Nombre        string   `json:"nombre"`
	Slug          string   `json:"slug"`
	Score         float64  `json:"score"`
	Coincidencias []string `json:"coincidencias"`
}

type AnalisisConvocatoria struct {
	AnalisisNSFW      AnalisisNSFW                `json:"analisis_nsfw"`
	AnalisisScam      AnalisisScam                `json:"analisis_scam"`
	AnalisisImagen    *AnalisisImagen             `json:"analisis_imagen,omitempty"`
	AnalisisLenguaje  AnalisisLenguajeManipulador `json:"analisis_lenguaje"`
	RiesgoGlobal      bool                        `json:"riesgo_global"`
	NivelRiesgo       string                      `json:"nivel_riesgo"` // ninguno|bajo|medio|alto
	SenalesDetectadas []string                   `json:"senales_detectadas"`
	CategoriasSugeridas []CategoriaSugerida      `json:"categorias_sugeridas"`
	Resumen           string                      `json:"resumen"`
	Timestamp         time.Time                   `json:"timestamp_analisis"`
	VersionModelo     string                      `json:"version_modelo"`
	AnalizadoPor      string                      `json:"analizado_por"` // ollama|groq|heuristic|hibrido|ninguno
}

type AnalisisResult struct {
	NivelRiesgoGlobal      string                 `json:"nivel_riesgo_global"`
	RequiereRevisionManual bool                   `json:"requiere_revision_manual"`
	Analisis               map[string]interface{} `json:"analisis_resultado"`
	Detallado              *AnalisisConvocatoria  `json:"detallado,omitempty"`
}

// Matchmaking domain
type MatchResult struct {
	Score              int      `json:"score"` // 0-100
	ScoreHeuristico    int      `json:"score_heuristico"`
	ScoreOllamaBonus   int      `json:"score_ollama_bonus"`
	PuntosFuertes      []string `json:"puntos_fuertes"`
	Brechas            []string `json:"brechas"`
	Recomendacion      string   `json:"recomendacion"`
	AnalizadoPor       string   `json:"analizado_por"`
	AnalizadoAt        string   `json:"analizado_at"`
	NSFW               bool     `json:"nsfw,omitempty"`
}
