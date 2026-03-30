import json
import re
import sys
from pathlib import Path

import pandas as pd

try:
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.linear_model import LogisticRegression
except Exception:
    TfidfVectorizer = None
    LogisticRegression = None


BASE_DIR = Path(__file__).resolve().parent
DATASET_PATH = BASE_DIR / "dataset_2.csv"


def normalize_text(text: str) -> str:
    return re.sub(r"\s+", " ", text.strip().lower())


def rule_based_category(text: str):
    rules = [
        ("lift_elevator", ["lift", "elevator"]),
        ("electrical", ["electric", "power", "socket", "wire", "voltage", "light", "fan", "switch", "meter"]),
        ("water_plumbing", ["tap", "pipe", "leak", "water", "drain", "plumb", "faucet"]),
        ("sewage", ["sewage", "drainage", "septic", "overflow", "gutter"]),
        ("cleaning", ["garbage", "trash", "clean", "sweep", "dirty", "waste"]),
        ("parking", ["parking", "car", "vehicle", "bike", "basement parking"]),
        ("amenities", ["gym", "pool", "clubhouse", "play area", "garden"]),
        ("civil", ["wall", "ceiling", "paint", "crack", "tile", "door", "window", "road", "pavement"]),
    ]

    for category, keywords in rules:
        if any(keyword in text for keyword in keywords):
            return category

    return None


def predict_priority(text: str, category: str) -> str:
    high_keywords = [
        "urgent",
        "immediately",
        "sparking",
        "shock",
        "fire",
        "burst",
        "flood",
        "overflow",
        "danger",
        "stuck",
        "not working",
        "emergency",
    ]
    high_categories = {"electrical", "lift_elevator", "sewage"}

    if category in high_categories:
        return "High"

    if any(keyword in text for keyword in high_keywords):
        return "High"

    return "Low"


def load_model():
    if TfidfVectorizer is None or LogisticRegression is None:
        return None, None

    df = pd.read_csv(DATASET_PATH)
    x_values = df["complaint_text"].astype(str).str.lower()
    y_values = df["category"].astype(str)

    vectorizer = TfidfVectorizer(ngram_range=(1, 2), stop_words="english")
    transformed = vectorizer.fit_transform(x_values)

    model = LogisticRegression(max_iter=1500)
    model.fit(transformed, y_values)

    return vectorizer, model


def predict_category(text: str) -> str:
    normalized = normalize_text(text)
    rule_match = rule_based_category(normalized)
    if rule_match:
        return rule_match

    vectorizer, model = load_model()
    if vectorizer is None or model is None:
        return "general"

    return model.predict(vectorizer.transform([normalized]))[0]


def main():
    complaint_text = " ".join(sys.argv[1:]).strip()
    if not complaint_text:
        raise ValueError("Complaint text is required")

    category = predict_category(complaint_text)
    priority = predict_priority(normalize_text(complaint_text), category)

    print(json.dumps({"category": category, "priority": priority}))


if __name__ == "__main__":
    main()
