import {
  Controller,
  BadRequestException,
  DefaultValuePipe,
  Get,
  ParseIntPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AdminGuard } from './guards/admin.guard';
import { ConvocatoriasAdminService } from './convocatorias-admin.service';

@Controller('admin/convocatorias')
@UseGuards(AdminGuard)
export class ConvocatoriasAdminController {
  constructor(private readonly convocatorias: ConvocatoriasAdminService) {}

  @Get()
  listar(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('page_size', new DefaultValuePipe(10), ParseIntPipe) pageSize: number,
    @Query('estado') estado?: string,
    @Query('salario_min') salarioMin?: string,
    @Query('salario_max') salarioMax?: string,
  ) {
    const parsedMin = salarioMin === undefined ? undefined : Number(salarioMin);
    const parsedMax = salarioMax === undefined ? undefined : Number(salarioMax);
    if (
      page < 1 ||
      pageSize < 1 ||
      pageSize > 100 ||
      (parsedMin !== undefined && (!Number.isFinite(parsedMin) || parsedMin < 0)) ||
      (parsedMax !== undefined && (!Number.isFinite(parsedMax) || parsedMax < 0))
    ) {
      throw new BadRequestException('Parámetros de paginación o salario inválidos');
    }

    return this.convocatorias.listar({
      page,
      pageSize,
      estado,
      salarioMin: parsedMin,
      salarioMax: parsedMax,
    });
  }

  @Get('stats')
  stats() {
    return this.convocatorias.estadisticas();
  }
}
