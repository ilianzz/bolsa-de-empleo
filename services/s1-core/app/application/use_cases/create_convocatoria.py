"""
UseCase: Crear Convocatoria – hexagonal puro
No conoce FastAPI ni Postgres; solo ports.
"""
from app.domain.entities.convocatoria import Convocatoria
from app.application.dto.convocatoria_dto import ConvocatoriaCreateDTO
from app.application.ports.out.convocatoria_repository import ConvocatoriaRepository


class CreateConvocatoriaUseCase:
    def __init__(self, repo: ConvocatoriaRepository):
        self.repo = repo

    async def execute(self, empresa_id: str, dto: ConvocatoriaCreateDTO) -> Convocatoria:
        convocatoria = Convocatoria(
            empresa_id=empresa_id,
            titulo=dto.titulo,
            descripcion=dto.descripcion,
            requisitos=dto.requisitos,
            funciones=dto.funciones,
            salario_min=dto.salario_min,
            salario_max=dto.salario_max,
            modalidad=dto.modalidad,
            tipo_contrato=dto.tipo_contrato,
            ubicacion=dto.ubicacion,
            vacantes=dto.vacantes,
            categorias_ids=dto.categorias_ids,
            fecha_cierre=dto.fecha_cierre,
        )
        return await self.repo.save(convocatoria)
