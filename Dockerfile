FROM python:3.11-slim

WORKDIR /app

# Prevent Python from writing .pyc files and buffer stdout/stderr
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

# Install dependencies
COPY requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r /app/requirements.txt

# Copy application source
COPY . /app

# Default port the app will listen on
ENV PORT=10000
ENV FLASK_DEBUG=0

EXPOSE 10000

# Use Gunicorn for production WSGI serving. Bind to $PORT (default 10000).
CMD ["sh", "-c", "exec gunicorn --workers 4 --bind 0.0.0.0:${PORT:-10000} app:app"]