"""
DTOs compartidos – respuestas paginadas, envoltorios API, errores.
Fuente: backend/app/utils/responses.py + frontend/lib/types.ts
"""
from typing import Any, Generic, TypeVar, Optional
from pydantic import BaseModel, Field

T = TypeVar("T")


class PaginationMeta(BaseModel):
    total: int
    page: int
    page_size: int
    total_pages: int
    has_next: bool = False
    has_prev: bool = False


class PaginatedResponse(BaseModel, Generic[T]):
    success: bool = True
    data: list[T]
    pagination: PaginationMeta
    message: Optional[str] = None


class ApiResponse(BaseModel, Generic[T]):
    success: bool = True
    data: Optional[T] = None
    message: Optional[str] = None


class ErrorResponse(BaseModel):
    success: bool = False
    message: str
    detail: Any | None = None
    data: None = None


class HealthResponse(BaseModel):
    status: str = "healthy"
    service: str
    version: str
    env: str
    dependencies: dict[str, str] = Field(default_factory=dict)
