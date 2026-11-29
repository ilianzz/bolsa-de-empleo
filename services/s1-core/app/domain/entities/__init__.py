"""Entidades puras – sin dependencias de Beanie/SQLAlchemy/FastAPI"""
from .user import User
from .convocatoria import Convocatoria
from .postulacion import Postulacion
from .contrato import Contrato
from .egresado import Egresado
from .empresa import Empresa

__all__ = ["User", "Convocatoria", "Postulacion", "Contrato", "Egresado", "Empresa"]
