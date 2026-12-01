# HireVerse AI Interview Service — production image (IS-ON-015)
# Build:  docker build -t hireverse-ai-interview ./ai-interview-service
# Run:    docker run -p 8000:8000 --env-file ai-interview-service/.env hireverse-ai-interview
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    APP_ENV=production \
    PORT=8000 \
    YOLO_MODEL_PATH=/app/models/yolov8n-pose.pt \
    YOLO_CONFIG_DIR=/tmp/Ultralytics

# ffmpeg: librosa/audioread decode the browser's audio/webm recordings
# libsndfile1: soundfile; libglib2.0-0: opencv-headless runtime dependency
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg libsndfile1 libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# CPU-only PyTorch first, so ultralytics doesn't pull the multi-GB CUDA build.
RUN pip install --index-url https://download.pytorch.org/whl/cpu torch torchvision

COPY requirements.txt .
RUN pip install -r requirements.txt

# Bake the YOLOv8 pose weights into the image (no download on first interview).
RUN mkdir -p /app/models \
    && cd /app/models \
    && python -c "from ultralytics import YOLO; YOLO('yolov8n-pose.pt')" \
    && test -f /app/models/yolov8n-pose.pt

COPY *.py ./
COPY questions/question_pool.json ./questions/question_pool.json

RUN useradd --create-home --uid 1001 appuser \
    && mkdir -p /app/results /app/eye_logs /app/sessions \
    && chown -R appuser:appuser /app
USER appuser

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
    CMD python -c "import os,urllib.request; urllib.request.urlopen(f'http://127.0.0.1:{os.environ.get(\"PORT\",\"8000\")}/health', timeout=4)"

# Sessions and rate limits live in process memory: exactly ONE worker.
CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT} --workers 1 --proxy-headers"]
