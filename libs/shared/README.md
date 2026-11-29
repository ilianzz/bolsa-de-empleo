# libs/shared – Contrato compartido entre servicios

Paquete interno (no publicado) que define DTOs, enums y eventos para garantizar compatibilidad entre S1, S2, S3 y el frontend.

## Uso

### Python (S1, S3 worker)

```python
from libs.shared.enums import RolUsuario, EstadoConvocatoria
from libs.shared.events import ConvocatoriaCreada
from libs.shared.dto import PaginatedResponse
```

### TypeScript (S2, Frontend)

```ts
import { RolUsuario, EstadoConvocatoria } from "@libs/shared/enums";
import { ConvocatoriaCreada } from "@libs/shared/events";
```

### Go (S3)

Los enums se consumen vía la copia en `services/s3-insight/libs/shared`.

> Cada servicio mantiene su propia copia de los archivos compartidos bajo `libs/shared/` para mantener independencia de despliegue.

## Estructura

```
libs/shared/
├── enums.py / enums.ts        # RolUsuario, Estado*, Tipo* (fuente de verdad)
├── dto.py / dto.ts            # PaginatedResponse, ApiResponse
├── events.py / events.ts      # ConvocatoriaCreada, ContratoOfertado...
└── README.md
```