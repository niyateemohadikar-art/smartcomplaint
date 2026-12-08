from datetime import datetime, timezone
from fastapi import FastAPI
from .classifier import analyze_complaint
from .config import MODEL_VERSION, SERVICE_NAME
from .schemas import AnalyzeRequest, AnalyzeResponse, HealthResponse

app = FastAPI(
    title="ResolveAI Triage Microservice",
    description="Strictly advisory NLP complaint classification, priority estimation, and department routing API.",
    version=MODEL_VERSION,
)


@app.get("/health", response_model=HealthResponse, tags=["Health"])
def health_check() -> HealthResponse:
    return HealthResponse(
        status="healthy",
        service=SERVICE_NAME,
        model_version=MODEL_VERSION,
        timestamp=datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    )


@app.post("/api/v1/analyze", response_model=AnalyzeResponse, tags=["Triage"])
def analyze_endpoint(payload: AnalyzeRequest) -> AnalyzeResponse:
    return analyze_complaint(payload)
