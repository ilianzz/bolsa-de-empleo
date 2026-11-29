#!/bin/sh
set -eu

: "${PGHOST:=postgres}"
: "${PGPORT:=5432}"
: "${PGDATABASE:=egresados_hex}"
: "${PGUSER:=egresados}"
: "${BACKUP_DIR:=/backups}"
: "${BACKUP_RETENTION_DAYS:=30}"

if [ -z "${PGPASSWORD:-}" ]; then
    echo "PGPASSWORD must be configured" >&2
    exit 1
fi

if [ -z "${MONGODB_URL:-}" ]; then
    echo "MONGODB_URL must be configured" >&2
    exit 1
fi

mkdir -p "$BACKUP_DIR"
stamp="$(date -u +%Y%m%dT%H%M%SZ)"

pg_dump \
    --host="$PGHOST" \
    --port="$PGPORT" \
    --username="$PGUSER" \
    --dbname="$PGDATABASE" \
    --format=custom \
    --file="$BACKUP_DIR/postgres-$stamp.dump"

mongodump \
    --uri="$MONGODB_URL" \
    --archive="$BACKUP_DIR/mongo-$stamp.archive.gz" \
    --gzip

find "$BACKUP_DIR" -type f -mtime "+$BACKUP_RETENTION_DAYS" -delete
