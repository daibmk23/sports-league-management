#!/bin/sh
set -e

DB_HOST="${DB_HOST:-db}"
DB_PORT="${DB_PORT:-3306}"

echo "Waiting for MySQL at $DB_HOST:$DB_PORT..."

# Wait until the TCP port is open
while ! nc -z "$DB_HOST" "$DB_PORT"; do
  echo "MySQL is unavailable - sleeping"
  sleep 1
done

echo "MySQL is up - running migrations..."
python manage.py migrate --noinput

echo "Starting Django development server..."
python manage.py runserver 0.0.0.0:8000
