from app.domain.entities.postulacion import Postulacion
from app.application.ports.out.postulacion_repository import PostulacionRepository
from app.application.ports.out.convocatoria_repository import ConvocatoriaRepository
from app.application.ports.out.event_publisher import EventPublisher
from libs.shared.events import PostulacionCreada


class PostularUseCase:
    def __init__(
        self,
        postulacion_repo: PostulacionRepository,
        convocatoria_repo: ConvocatoriaRepository,
        publisher: EventPublisher,
    ):
        self.postulacion_repo = postulacion_repo
        self.convocatoria_repo = convocatoria_repo
        self.publisher = publisher

    async def execute(self, egresado_id: str, empresa_id: str, convocatoria_id: str, cv_url: str | None = None) -> Postulacion:
        convocatoria = await self.convocatoria_repo.find_by_id(convocatoria_id)
        if not convocatoria:
            raise ValueError("Convocatoria no encontrada")
        if not convocatoria.puede_postular():
            raise ValueError("Convocatoria no disponible para postulación")

        if await self.postulacion_repo.exists(egresado_id, convocatoria_id):
            raise ValueError("Ya postulado a esta convocatoria")

        postulacion = Postulacion(
            egresado_id=egresado_id,
            convocatoria_id=convocatoria_id,
            empresa_id=empresa_id,
            cv_url=cv_url,
        )
        saved = await self.postulacion_repo.save(postulacion)

        event = PostulacionCreada(
            aggregate_id=saved.id,
            payload={
                "postulacion_id": saved.id,
                "egresado_id": egresado_id,
                "convocatoria_id": convocatoria_id,
                "empresa_id": empresa_id,
            },
        )
        await self.publisher.publish(event)
        return saved
