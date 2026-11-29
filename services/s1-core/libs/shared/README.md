# libs/shared – Contrato compartido (copia local de S1)

Copia local de los enums, DTOs y eventos compartidos. Mantener sincronizada con `libs/shared/`.

## Uso

```python
from libs.shared.enums import RolUsuario, EstadoConvocatoria
from libs.shared.events import ConvocatoriaCreada
from libs.shared.dto import PaginatedResponse
```

## Estructura

```
libs/shared/
├── enums.py
├── dto.py
├── events.py
└── README.md
```