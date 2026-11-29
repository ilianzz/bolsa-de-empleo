#!/bin/bash
set -Eeuo pipefail

: "${MONGO_INITDB_DATABASE:?Mongo database name is required}"
: "${MONGODB_APP_USER:?Mongo application username is required}"
: "${MONGODB_APP_PASSWORD:?Mongo application password is required}"

for value in "$MONGO_INITDB_DATABASE" "$MONGODB_APP_USER" "$MONGODB_APP_PASSWORD"; do
  if [[ ! "$value" =~ ^[A-Za-z0-9_-]+$ ]]; then
    echo "Mongo database names, usernames, and passwords must use only letters, numbers, _ or -." >&2
    exit 1
  fi
done

if (( ${#MONGODB_APP_PASSWORD} < 16 )); then
  echo "MONGODB_APP_PASSWORD must be at least 16 characters." >&2
  exit 1
fi

mongosh --quiet "$MONGO_INITDB_DATABASE" --eval \
  "db.createUser({user: '$MONGODB_APP_USER', pwd: '$MONGODB_APP_PASSWORD', roles: [{role: 'readWrite', db: '$MONGO_INITDB_DATABASE'}]})"
