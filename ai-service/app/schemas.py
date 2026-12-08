from typing import Literal, Optional
from pydantic import BaseModel, Field

CategoryType = Literal[
    "IT & Network",
    "Infrastructure & Maintenance",
    "Hostel & Dining",
    "Sanitation & Housekeeping",
    "Campus Security",
    "Academic Administration",
]

PriorityLevel = Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]


class HealthResponse(BaseModel):
    status: Literal["healthy"]
    service: str
    model_version: str
    timestamp: str


class AnalyzeRequest(BaseModel):
    complaintId: str = Field(..., min_length=3, max_length=64)
    title: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=3, max_length=5000)
    campusZone: str = Field(..., min_length=2, max_length=120)
    submittedByRole: Optional[str] = Field(default="COMPLAINANT", max_length=40)


class ClassificationResult(BaseModel):
    category: CategoryType
    subCategory: str
    confidence: float = Field(..., ge=0.0, le=1.0)


class PriorityEstimation(BaseModel):
    level: PriorityLevel
    score: float = Field(..., ge=0.0, le=1.0)
    rationale: str


class RoutingRecommendation(BaseModel):
    departmentCode: str
    departmentName: str
    confidence: float = Field(..., ge=0.0, le=1.0)


class AnalyzeResponse(BaseModel):
    complaintId: str
    classification: ClassificationResult
    priorityEstimation: PriorityEstimation
    routingRecommendation: RoutingRecommendation
    requiresManualReview: bool
    modelVersion: str
