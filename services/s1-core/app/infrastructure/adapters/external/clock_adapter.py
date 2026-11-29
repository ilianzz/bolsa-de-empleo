class ClockAdapter:
    from datetime import datetime, timezone, timedelta
    def now(self):
        from datetime import datetime, timezone
        return datetime.now(timezone.utc)
    def add_business_days(self, start, days):
        # stub simple + days (sin festivos)
        from datetime import timedelta
        return start + timedelta(days=days)
