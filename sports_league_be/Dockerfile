FROM python:3.10-slim

# No .pyc files, no buffered stdout
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

# System deps: compiler + MySQL client dev libs + pkg-config + netcat
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
      build-essential \
      default-libmysqlclient-dev \
      pkg-config \
      netcat-openbsd && \
    rm -rf /var/lib/apt/lists/*

# Python deps
COPY requirements.txt /app/
RUN pip install --no-cache-dir -r requirements.txt

# Project code
COPY . /app

# Wait-for-DB script
COPY wait_for_db.sh /wait_for_db.sh
RUN sed -i 's/\r$//' /wait_for_db.sh && chmod +x /wait_for_db.sh

EXPOSE 8000

CMD ["/wait_for_db.sh"]
