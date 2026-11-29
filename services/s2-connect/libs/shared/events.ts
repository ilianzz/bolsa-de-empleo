/**
 * Eventos de dominio – contrato async entre servicios.
 * Mirror de libs/shared/events.py
 */

export interface DomainEvent<TPayload = Record<string, unknown>> {
  event_id: string;
  event_type: string;
  aggregate_type: string;
  aggregate_id: string;
  occurred_at: string; // ISO
  version: number;
  payload: TPayload;
  metadata?: Record<string, unknown>;
}

export type ConvocatoriaCreadaPayload = {
  convocatoria_id: string;
  empresa_id: string;
  titulo: string;
  modalidad: string;
  ubicacion: string;
};

export type ConvocatoriaAnalizadaPayload = {
  convocatoria_id: string;
  nivel_riesgo_global: string;
  requiere_revision_manual: boolean;
  analisis_resultado: Record<string, unknown>;
};

export type ContratoOfertadoPayload = {
  contrato_id: string;
  egresado_id: string;
  empresa_id: string;
  codigo_unico: string;
  fecha_limite_respuesta: string;
};

export type NotificacionSolicitadaPayload = {
  canal: "email" | "whatsapp";
  destinatario: string;
  template: string;
  datos: Record<string, unknown>;
};

export interface OutboxRecord {
  id: string;
  event_type: string;
  aggregate_type: string;
  aggregate_id: string;
  payload: Record<string, unknown>;
  created_at: string;
  published: boolean;
  published_at?: string;
  retry_count: number;
  last_error?: string;
}
