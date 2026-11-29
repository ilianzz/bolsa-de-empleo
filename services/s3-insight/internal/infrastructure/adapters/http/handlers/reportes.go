package handlers

import (
	"bytes"
	"fmt"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/jung-kurt/gofpdf"
	"github.com/xuri/excelize/v2"

	"s3-insight/internal/application/ports"
)

func ReportesPDFHandler(useCases ports.InsightUseCases) gin.HandlerFunc {
	return func(c *gin.Context) {
		ind := useCases.ObtenerIndicadoresCNA(c.Request.Context(), "todo")
		dash := useCases.ObtenerDashboard(c.Request.Context())

		pdf := gofpdf.New("P", "mm", "A4", "")
		pdf.AddPage()
		// Header
		pdf.SetFont("Arial", "B", 16)
		pdf.SetFillColor(24, 102, 143) // #18668F
		pdf.SetTextColor(255, 255, 255)
		pdf.CellFormat(0, 12, "Institucion Universitaria del Putumayo", "0", 1, "C", true, 0, "")
		pdf.SetFont("Arial", "", 10)
		pdf.SetTextColor(0, 0, 0)
		pdf.CellFormat(0, 8, fmt.Sprintf("Reporte CNA - %s", time.Now().Format("02/01/2006")), "0", 1, "C", false, 0, "")
		pdf.Ln(4)

		// Dashboard
		pdf.SetFont("Arial", "B", 12)
		pdf.SetFillColor(244, 242, 238)
		pdf.CellFormat(0, 8, "  Indicadores Generales", "1", 1, "L", true, 0, "")
		pdf.SetFont("Arial", "", 10)
		rows := [][]string{
			{"Total egresados", fmt.Sprintf("%d", ind.TotalEgresados)},
			{"Tasa empleabilidad", fmt.Sprintf("%.1f%%", dash.TasaEmpleabilidad)},
			{"Total empresas", fmt.Sprintf("%d", dash.TotalEmpresas)},
			{"Total convocatorias", fmt.Sprintf("%d", dash.TotalConvocatorias)},
			{"Postulaciones mes", fmt.Sprintf("%d", dash.PostulacionesMesActual)},
		}
		for _, r := range rows {
			pdf.CellFormat(95, 7, r[0], "1", 0, "L", false, 0, "")
			pdf.CellFormat(95, 7, r[1], "1", 1, "R", false, 0, "")
		}
		pdf.Ln(4)

		// Empleabilidad por programa
		pdf.SetFont("Arial", "B", 11)
		pdf.CellFormat(0, 8, "  Empleabilidad por Programa", "1", 1, "L", true, 0, "")
		pdf.SetFont("Arial", "B", 9)
		pdf.CellFormat(70, 7, "Programa", "1", 0, "C", true, 0, "")
		pdf.CellFormat(30, 7, "Total", "1", 0, "C", true, 0, "")
		pdf.CellFormat(30, 7, "Empleados", "1", 0, "C", true, 0, "")
		pdf.CellFormat(30, 7, "Tasa", "1", 1, "C", true, 0, "")
		pdf.SetFont("Arial", "", 8)
		for _, p := range ind.EmpleabilidadPorPrograma {
			pdf.CellFormat(70, 6, truncate(p.Programa, 38), "1", 0, "L", false, 0, "")
			pdf.CellFormat(30, 6, fmt.Sprintf("%d", p.Total), "1", 0, "C", false, 0, "")
			pdf.CellFormat(30, 6, fmt.Sprintf("%d", p.Empleados), "1", 0, "C", false, 0, "")
			pdf.CellFormat(30, 6, fmt.Sprintf("%.1f%%", p.Tasa), "1", 1, "C", false, 0, "")
		}
		pdf.Ln(4)

		// Distribución salarial
		pdf.SetFont("Arial", "B", 11)
		pdf.CellFormat(0, 8, "  Distribucion Salarial", "1", 1, "L", true, 0, "")
		pdf.SetFont("Arial", "B", 9)
		pdf.CellFormat(95, 7, "Rango salarial", "1", 0, "C", true, 0, "")
		pdf.CellFormat(95, 7, "Cantidad", "1", 1, "C", true, 0, "")
		pdf.SetFont("Arial", "", 9)
		for _, s := range ind.DistribucionSalarial {
			pdf.CellFormat(95, 6, s.Rango, "1", 0, "L", false, 0, "")
			pdf.CellFormat(95, 6, fmt.Sprintf("%d", s.Cantidad), "1", 1, "C", false, 0, "")
		}
		pdf.Ln(6)
		pdf.SetFont("Arial", "I", 8)
		pdf.CellFormat(0, 5, "Generado por S3 INSIGHT Hexagonal - Fase 5", "0", 1, "C", false, 0, "")
		pdf.CellFormat(0, 5, fmt.Sprintf("Scope: %s | %s", ind.Scope, time.Now().Format(time.RFC3339)), "0", 1, "C", false, 0, "")

		var buf bytes.Buffer
		if err := pdf.Output(&buf); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": err.Error()})
			return
		}
		c.Header("Content-Disposition", "attachment; filename=\"Reporte_CNA_UniPutumayo.pdf\"")
		c.Data(http.StatusOK, "application/pdf", buf.Bytes())
	}
}

func ReportesExcelHandler(useCases ports.InsightUseCases) gin.HandlerFunc {
	return func(c *gin.Context) {
		ind := useCases.ObtenerIndicadoresCNA(c.Request.Context(), "todo")
		dash := useCases.ObtenerDashboard(c.Request.Context())

		f := excelize.NewFile()
		// Sheet 1: Resumen
		sheet := "Resumen"
		f.SetSheetName("Sheet1", sheet)
		f.SetCellValue(sheet, "A1", "Institucion Universitaria del Putumayo - Reporte CNA")
		f.SetCellValue(sheet, "A2", time.Now().Format("02/01/2006 15:04"))
		f.SetCellValue(sheet, "A4", "Indicador")
		f.SetCellValue(sheet, "B4", "Valor")
		rows := [][]interface{}{
			{"Total egresados", ind.TotalEgresados},
			{"Tasa empleabilidad (%)", dash.TasaEmpleabilidad},
			{"Total empresas", dash.TotalEmpresas},
			{"Total convocatorias", dash.TotalConvocatorias},
		}
		for i, r := range rows {
			f.SetCellValue(sheet, fmt.Sprintf("A%d", 5+i), r[0])
			f.SetCellValue(sheet, fmt.Sprintf("B%d", 5+i), r[1])
		}
		// Sheet 2: Empleabilidad
		sheet2 := "Empleabilidad"
		f.NewSheet(sheet2)
		f.SetCellValue(sheet2, "A1", "Programa")
		f.SetCellValue(sheet2, "B1", "Total")
		f.SetCellValue(sheet2, "C1", "Empleados")
		f.SetCellValue(sheet2, "D1", "Tasa %")
		for i, p := range ind.EmpleabilidadPorPrograma {
			f.SetCellValue(sheet2, fmt.Sprintf("A%d", 2+i), p.Programa)
			f.SetCellValue(sheet2, fmt.Sprintf("B%d", 2+i), p.Total)
			f.SetCellValue(sheet2, fmt.Sprintf("C%d", 2+i), p.Empleados)
			f.SetCellValue(sheet2, fmt.Sprintf("D%d", 2+i), p.Tasa)
		}
		// Sheet 3: Salarios
		sheet3 := "Salarios"
		f.NewSheet(sheet3)
		f.SetCellValue(sheet3, "A1", "Rango")
		f.SetCellValue(sheet3, "B1", "Cantidad")
		for i, s := range ind.DistribucionSalarial {
			f.SetCellValue(sheet3, fmt.Sprintf("A%d", 2+i), s.Rango)
			f.SetCellValue(sheet3, fmt.Sprintf("B%d", 2+i), s.Cantidad)
		}
		f.SetActiveSheet(0)

		var buf bytes.Buffer
		if _, err := f.WriteTo(&buf); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": err.Error()})
			return
		}
		c.Header("Content-Disposition", "attachment; filename=\"Reporte_CNA_UniPutumayo.xlsx\"")
		c.Data(http.StatusOK, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buf.Bytes())
	}
}

func truncate(s string, n int) string {
	if len(s) <= n {
		return s
	}
	return s[:n-3] + "..."
}
