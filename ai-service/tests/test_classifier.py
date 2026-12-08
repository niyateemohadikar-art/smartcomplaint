import time
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "healthy"
    assert body["service"] == "resolveai-triage-engine"
    assert body["model_version"] == "v1.0.0"
    assert "timestamp" in body


def test_electrical_hazard_critical_classification():
    payload = {
        "complaintId": "CMP-2026-00482",
        "title": "Exposed electrical wiring near Block C stairwell",
        "description": "Sparking wire hanging from the ceiling junction box on the 2nd floor landing near Room 204.",
        "campusZone": "Academic Block C",
        "submittedByRole": "COMPLAINANT",
    }
    start = time.perf_counter()
    response = client.post("/api/v1/analyze", json=payload)
    elapsed_ms = (time.perf_counter() - start) * 1000

    assert response.status_code == 200
    assert elapsed_ms < 500
    body = response.json()
    assert body["complaintId"] == "CMP-2026-00482"
    assert body["classification"]["category"] == "Infrastructure & Maintenance"
    assert body["classification"]["subCategory"] == "Electrical Hazard"
    assert body["classification"]["confidence"] >= 0.85
    assert body["priorityEstimation"]["level"] == "CRITICAL"
    assert body["routingRecommendation"]["departmentCode"] == "DEPT_ELEC_MAINT"
    assert body["requiresManualReview"] is False
    assert body["modelVersion"] == "v1.0.0"


def test_it_network_outage_classification():
    payload = {
        "complaintId": "CMP-2026-00483",
        "title": "Eduroam Wi-Fi outage in Computer Center Labs",
        "description": "Students cannot access LMS or internet across all lab workstations since morning.",
        "campusZone": "Computer Center & Labs",
    }
    response = client.post("/api/v1/analyze", json=payload)
    assert response.status_code == 200
    body = response.json()
    assert body["classification"]["category"] == "IT & Network"
    assert body["routingRecommendation"]["departmentCode"] == "DEPT_IT_NET"
    assert body["priorityEstimation"]["level"] in ("HIGH", "MEDIUM")


def test_hostel_sanitation_security_academic_domains():
    cases = [
        (
            {
                "complaintId": "CMP-2026-00101",
                "title": "Spoiled food served in Central Dining Hall mess",
                "description": "Several hostel students reported contaminated dinner and foul food taste.",
                "campusZone": "Central Dining Hall",
            },
            "Hostel & Dining",
            "DEPT_HOSTEL_DINING",
        ),
        (
            {
                "complaintId": "CMP-2026-00102",
                "title": "Overflowing garbage and unclean washroom on 3rd floor",
                "description": "Strong odor and clogged restroom drains require urgent housekeeping.",
                "campusZone": "Academic Block B",
            },
            "Sanitation & Housekeeping",
            "DEPT_SANITATION",
        ),
        (
            {
                "complaintId": "CMP-2026-00103",
                "title": "CCTV camera not working and unauthorized person near gate",
                "description": "Security guard absent and dark parking lot increases theft risk.",
                "campusZone": "Main Gate & Parking",
            },
            "Campus Security",
            "DEPT_SECURITY",
        ),
        (
            {
                "complaintId": "CMP-2026-00104",
                "title": "Transcript and bonafide certificate delayed by registrar",
                "description": "Exam revaluation grade update and scholarship verification pending for two weeks.",
                "campusZone": "Administration Building",
            },
            "Academic Administration",
            "DEPT_ACAD_ADMIN",
        ),
    ]

    for payload, expected_category, expected_dept in cases:
        res = client.post("/api/v1/analyze", json=payload)
        assert res.status_code == 200
        data = res.json()
        assert data["classification"]["category"] == expected_category
        assert data["routingRecommendation"]["departmentCode"] == expected_dept


def test_ambiguous_short_input_triggers_manual_review():
    payload = {
        "complaintId": "CMP-2026-00499",
        "title": "Issue in building",
        "description": "Something seems wrong here please check.",
        "campusZone": "Central Library",
    }
    response = client.post("/api/v1/analyze", json=payload)
    assert response.status_code == 200
    body = response.json()
    assert body["classification"]["confidence"] < 0.60
    assert body["requiresManualReview"] is True


def test_invalid_payload_returns_422():
    response = client.post("/api/v1/analyze", json={"complaintId": "x", "title": "a"})
    assert response.status_code == 422
