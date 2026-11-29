import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Pool, QueryResultRow } from 'pg';

type ConvocatoriaRow = QueryResultRow & {
  id: string;
  titulo: string;
  estado: string;
  empresa_id: string;
  empresa_nombre: string;
  modalidad: string;
  tipo_contrato: string;
  ubicacion: string;
  vacantes: number;
  total_postulaciones: number;
  salario_min: number | null;
  salario_max: number | null;
  salario_visible: boolean;
  fecha_publicacion: Date | null;
  fecha_cierre: Date | null;
  categorias_ids: string[] | null;
  categorias_nombres: string[] | null;
  created_at: Date | null;
  descripcion: string;
  requisitos: string | null;
  funciones: string | null;
  motivo_rechazo: string | null;
  observaciones_admin: string | null;
  nivel_riesgo_global: string | null;
  requiere_revision_manual: boolean;
};

const poolProvider = 'S2_POSTGRES_POOL';

@Injectable()
export class ConvocatoriasAdminService implements OnModuleDestroy {
  constructor(private readonly pool: Pool) {}

  async listar(options: {
    page: number;
    pageSize: number;
    estado?: string;
    salarioMin?: number;
    salarioMax?: number;
  }) {
    const filters = ['c.is_deleted = false'];
    const values: Array<string | number> = [];
    const addFilter = (value: string | number, expression: (index: number) => string) => {
      values.push(value);
      filters.push(expression(values.length));
    };

    if (options.estado) {
      addFilter(options.estado, (index) => `c.estado = $${index}`);
    }
    if (options.salarioMin !== undefined) {
      addFilter(options.salarioMin, (index) =>
        `(c.salario_max IS NULL OR c.salario_max >= $${index})`,
      );
    }
    if (options.salarioMax !== undefined) {
      addFilter(options.salarioMax, (index) =>
        `(c.salario_min IS NULL OR c.salario_min <= $${index})`,
      );
    }

    const where = filters.join(' AND ');
    const countResult = await this.pool.query<{ total: string }>(
      `SELECT count(*)::text AS total FROM convocatorias c WHERE ${where}`,
      values,
    );
    const total = Number(countResult.rows[0]?.total ?? 0);
    const pageValues = [...values, options.pageSize, (options.page - 1) * options.pageSize];
    const rows = await this.pool.query<ConvocatoriaRow>(
      `SELECT
         c.id, c.titulo, c.estado, c.empresa_id, e.razon_social AS empresa_nombre,
         c.modalidad, c.tipo_contrato, c.ubicacion, c.vacantes,
         c.total_postulaciones, c.salario_min, c.salario_max, c.salario_visible,
         c.fecha_publicacion, c.fecha_cierre, c.categorias_ids, c.categorias_nombres,
         c.created_at, c.descripcion, c.requisitos, c.funciones, c.motivo_rechazo,
         c.observaciones_admin, c.nivel_riesgo_global, c.requiere_revision_manual
       FROM convocatorias c
       JOIN empresas e ON e.id = c.empresa_id
       WHERE ${where}
       ORDER BY c.created_at DESC NULLS LAST, c.id
       LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      pageValues,
    );

    const totalPages = Math.ceil(total / options.pageSize);
    return {
      success: true,
      data: rows.rows.map((row) => ({
        ...row,
        categorias_ids: row.categorias_ids ?? [],
        categorias_nombres: row.categorias_nombres ?? [],
      })),
      pagination: {
        total,
        page: options.page,
        page_size: options.pageSize,
        total_pages: totalPages,
        has_next: options.page < totalPages,
        has_prev: options.page > 1,
      },
    };
  }

  async estadisticas() {
    const result = await this.pool.query<{ estado: string; total: string }>(
      `SELECT estado, count(*)::text AS total
       FROM convocatorias
       WHERE is_deleted = false
       GROUP BY estado`,
    );
    const counts = new Map(result.rows.map((row) => [row.estado, Number(row.total)]));
    const pendientes = counts.get('pendiente') ?? 0;
    const aprobadas = counts.get('aprobada') ?? 0;
    const rechazadas = counts.get('rechazada') ?? 0;
    const cerradas = counts.get('cerrada') ?? 0;
    const pausadas = counts.get('pausada') ?? 0;
    const canceladas = counts.get('cancelada') ?? 0;

    return {
      total: [...counts.values()].reduce((sum, count) => sum + count, 0),
      pendientes,
      aprobadas,
      rechazadas,
      cerradas,
      pausadas,
      canceladas,
    };
  }

  async onModuleDestroy() {
    await this.pool.end();
  }
}

export { poolProvider };
