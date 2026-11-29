"""
Entidad User – pura (hexagonal)
No hereda de Beanie Document. La persistencia es responsabilidad de adapters.
"""
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4

from libs.shared.enums import RolUsuario  # vía Python path /libs


@dataclass
class User:
    id: str = field(default_factory=lambda: str(uuid4()))
    email: str = ""
    password_hash: str = ""
    rol: RolUsuario = RolUsuario.EGRESADO
    is_active: bool = True
    is_verified: bool = False
    is_deleted: bool = False
    must_change_password: bool = False
    totp_secret: Optional[str] = None
    is_2fa_enabled: bool = False
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    last_login: Optional[datetime] = None

    def can_login(self) -> bool:
        return self.is_active and not self.is_deleted and self.is_verified

    def has_role(self, *roles: RolUsuario) -> bool:
        return self.rol in roles

    def is_higher_than(self, other: RolUsuario) -> bool:
        from libs.shared.enums import ROLE_HIERARCHY
        return ROLE_HIERARCHY[self.rol] < ROLE_HIERARCHY[other]
