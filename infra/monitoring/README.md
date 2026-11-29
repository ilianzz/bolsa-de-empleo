# Monitoring

Observabilidad del stack mediante Prometheus + Grafana.

- Endpoints `/metrics` expuestos en S1, S2 y S3.
- Configuración: `prometheus.yml`.
- Dashboards y datasources en `grafana/`.

## Uso local

```powershell
docker compose up -d prometheus grafana
```

- Prometheus: http://localhost:9090
- Grafana: http://localhost:3001 (admin/admin por defecto en desarrollo)

Los logs de los servicios se consultan con `docker compose logs -f <servicio>`. Health checks disponibles en `/health` de cada servicio.