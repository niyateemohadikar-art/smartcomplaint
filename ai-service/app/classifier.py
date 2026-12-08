import math
import re
from .config import (
    CATEGORY_RULES,
    CRITICAL_SIGNALS,
    DEPARTMENT_BY_CATEGORY,
    HIGH_SIGNALS,
    LOW_SIGNALS,
    MANUAL_REVIEW_THRESHOLD,
    MODEL_VERSION,
)
from .schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    ClassificationResult,
    PriorityEstimation,
    RoutingRecommendation,
)


def _normalize(text: str) -> str:
    return re.sub(r"\s+", " ", text.lower()).strip()


def _detect_subcategory(category: str, combined_text: str) -> str:
    rules = CATEGORY_RULES[category]
    best_sub = rules["defaultSubCategory"]
    best_hits = 0

    for sub_name, terms in rules["subCategories"]:
        hits = sum(1 for term in terms if term in combined_text)
        if hits > best_hits:
            best_hits = hits
            best_sub = sub_name

    return best_sub


def _score_categories(title_norm: str, desc_norm: str, zone_norm: str) -> tuple[str, float, list[str]]:
    scores: dict[str, float] = {}
    matched_terms: dict[str, list[str]] = {}

    for category, rules in CATEGORY_RULES.items():
        score = 0.0
        hits: list[str] = []

        for keyword, weight in rules["keywords"].items():
            in_title = keyword in title_norm
            in_desc = keyword in desc_norm
            if in_title or in_desc:
                # Title cues carry stronger intent signal than body mentions
                multiplier = 1.6 if in_title else 1.0
                if in_title and in_desc:
                    multiplier = 2.0
                score += weight * multiplier
                hits.append(keyword.strip())

        for hint in rules.get("zoneHints", []):
            if hint in zone_norm:
                score += 0.45

        scores[category] = score
        matched_terms[category] = hits

    ranked = sorted(scores.items(), key=lambda item: item[1], reverse=True)
    top_category, top_score = ranked[0]
    second_score = ranked[1][1] if len(ranked) > 1 else 0.0

    # If no meaningful domain signals matched, drop confidence below manual review threshold
    if top_score < 1.8:
        confidence = round(min(0.55, 0.32 + (top_score * 0.12)), 2)
        return top_category, confidence, matched_terms[top_category]

    margin = max(0.0, top_score - second_score)
    # Calibrated logistic mapping of signal strength and separation margin
    raw_conf = 1.0 / (1.0 + math.exp(-(0.38 * top_score + 0.35 * margin - 1.1)))
    confidence = round(min(0.98, max(0.42, raw_conf)), 2)

    return top_category, confidence, matched_terms[top_category]


def _estimate_priority(combined_text: str, zone_norm: str, category: str) -> tuple[str, float, str]:
    crit_hits = [sig for sig in CRITICAL_SIGNALS if sig in combined_text]
    if crit_hits:
        score = round(min(0.99, 0.88 + 0.03 * len(crit_hits)), 2)
        quoted = ", ".join(f"'{h}'" for h in crit_hits[:3])
        return (
            "CRITICAL",
            score,
            f"Detected active safety or severe hazard indicators ({quoted}) in {zone_norm or 'campus zone'}.",
        )

    high_hits = [sig for sig in HIGH_SIGNALS if sig in combined_text]
    if high_hits:
        score = round(min(0.87, 0.72 + 0.04 * len(high_hits)), 2)
        quoted = ", ".join(f"'{h}'" for h in high_hits[:3])
        return (
            "HIGH",
            score,
            f"Identified urgent operational disruption signals ({quoted}) requiring prompt {category} attention.",
        )

    low_hits = [sig for sig in LOW_SIGNALS if sig in combined_text]
    if low_hits and len(combined_text) < 180:
        quoted = ", ".join(f"'{h}'" for h in low_hits[:2])
        return (
            "LOW",
            0.66,
            f"Routine or minor service request ({quoted}) with no immediate safety or outage impact.",
        )

    return (
        "MEDIUM",
        0.70,
        f"Standard {category} issue affecting campus operations without acute safety escalation.",
    )


def analyze_complaint(request: AnalyzeRequest) -> AnalyzeResponse:
    title_norm = _normalize(request.title)
    desc_norm = _normalize(request.description)
    zone_norm = _normalize(request.campusZone)
    combined_text = f"{title_norm} {desc_norm}"

    category, category_conf, _matched = _score_categories(title_norm, desc_norm, zone_norm)
    sub_category = _detect_subcategory(category, combined_text)
    priority_level, priority_score, rationale = _estimate_priority(
        combined_text, request.campusZone, category
    )

    dept = DEPARTMENT_BY_CATEGORY[category]
    routing_conf = round(max(0.30, min(0.97, category_conf - 0.03)), 2)
    requires_manual_review = category_conf < MANUAL_REVIEW_THRESHOLD

    if requires_manual_review:
        rationale = (
            f"Low classification confidence ({int(category_conf * 100)}%) due to brief or ambiguous "
            f"problem description; flagged for manual administrative triage."
        )

    return AnalyzeResponse(
        complaintId=request.complaintId,
        classification=ClassificationResult(
            category=category,
            subCategory=sub_category,
            confidence=category_conf,
        ),
        priorityEstimation=PriorityEstimation(
            level=priority_level,
            score=priority_score,
            rationale=rationale,
        ),
        routingRecommendation=RoutingRecommendation(
            departmentCode=dept["departmentCode"],
            departmentName=dept["departmentName"],
            confidence=routing_conf,
        ),
        requiresManualReview=requires_manual_review,
        modelVersion=MODEL_VERSION,
    )
