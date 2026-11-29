# S3 INSIGHT – Go gateway + Python worker sidecar
FROM golang:1.23-alpine AS go-builder
WORKDIR /src
RUN apk add --no-cache git
COPY go.mod ./
# Genera go.sum si falta
RUN go mod tidy
COPY . .
RUN go mod tidy && CGO_ENABLED=0 go build -o /bin/s3-insight ./cmd/server

FROM python:3.13-slim AS python-worker
WORKDIR /worker
COPY worker/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY worker/ .

FROM alpine:3.20
RUN apk add --no-cache ca-certificates python3 py3-pip
COPY --from=go-builder /bin/s3-insight /usr/local/bin/s3-insight
COPY --from=python-worker /usr/local/lib/python3.13/site-packages /usr/local/lib/python3.13/site-packages
COPY --from=python-worker /worker /worker
COPY --from=go-builder /src/internal /internal

EXPOSE 8002 8003
HEALTHCHECK --interval=15s --timeout=5s --retries=3 --start-period=20s \
  CMD wget -qO- http://localhost:8002/health || exit 1

CMD ["s3-insight"]
