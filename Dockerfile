# Backend container. Build:  docker build -t algorag .
# Run alongside docker-compose's postgres:
#   docker run --net=host -e DATABASE_URL=... algorag
FROM python:3.12-slim

WORKDIR /srv
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app/ app/

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
