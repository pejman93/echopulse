FROM python:3.12-slim

ENV PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    FLASK_ENV=production \
    TRUST_PROXY=true

WORKDIR /app

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .

EXPOSE 8080

# One worker: Socket.IO state and the rate limiter live in process memory.
CMD gunicorn --worker-class gthread --workers 1 --threads 16 --timeout 120 \
    --bind 0.0.0.0:${PORT:-8080} wsgi:app
