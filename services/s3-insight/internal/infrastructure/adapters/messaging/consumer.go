package messaging

import (
	"encoding/json"
	"log"
	"os"

	amqp "github.com/rabbitmq/amqp091-go"

	"s3-insight/internal/infrastructure/adapters/ai"
)

type RabbitConsumer struct {
	ai *ai.AIStrategyAdapter
}

func NewRabbitConsumer(adapter *ai.AIStrategyAdapter) *RabbitConsumer {
	return &RabbitConsumer{ai: adapter}
}

type DomainEvent struct {
	EventType     string                 `json:"event_type"`
	AggregateType string                 `json:"aggregate_type"`
	AggregateID   string                 `json:"aggregate_id"`
	Payload       map[string]interface{} `json:"payload"`
}

func (c *RabbitConsumer) Start() error {
	url := os.Getenv("RABBITMQ_URL")
	if url == "" {
		url = "amqp://guest:guest@localhost:5672/"
	}
	conn, err := amqp.Dial(url)
	if err != nil {
		return err
	}
	ch, err := conn.Channel()
	if err != nil {
		return err
	}
	if err := ch.ExchangeDeclare("domain_events", "topic", true, false, false, false, nil); err != nil {
		return err
	}
	q, err := ch.QueueDeclare("s3_insight_queue", true, false, false, false, nil)
	if err != nil {
		return err
	}
	_ = ch.QueueBind(q.Name, "convocatoria.creada", "domain_events", false, nil)
	_ = ch.QueueBind(q.Name, "convocatoria.*", "domain_events", false, nil)

	msgs, err := ch.Consume(q.Name, "", true, false, false, false, nil)
	if err != nil {
		return err
	}
	log.Println("🐰 S3 Rabbit consumer esperando convocatoria.creada ...")
	go func() {
		for d := range msgs {
			var ev DomainEvent
			if err := json.Unmarshal(d.Body, &ev); err != nil {
				log.Printf("S3 bad event: %v", err)
				continue
			}
			log.Printf("📩 S3 recibió %s id=%s", ev.EventType, ev.AggregateID)
			// Fase 3: llamar a S1 PATCH /convocatorias/{id}/analisis
			// Fase 0: solo log + métrica
			if ev.EventType == "convocatoria.creada" {
				titulo, _ := ev.Payload["titulo"].(string)
				desc, _ := ev.Payload["descripcion"].(string)
				res, _ := c.ai.Analizar(nil, titulo, desc)
				log.Printf("🧠 S3 análisis %s -> nivel=%s revision=%v", ev.AggregateID, res.NivelRiesgoGlobal, res.RequiereRevisionManual)
				// TODO Fase 3: HTTP PATCH http://s1-core:8000/api/v1/core/convocatorias/{id}/analisis
			}
		}
	}()
	select {} // block
}
