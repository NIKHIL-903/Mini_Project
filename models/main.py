import json
import re
import sys
from pathlib import Path

import pandas as pd

from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.svm import LinearSVC
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix


BASE_DIR = Path(__file__).resolve().parent
DATASET_PATH = BASE_DIR / "dataset_2.csv"


def normalize_text(text):
    return re.sub(r"\s+", " ", text.strip().lower())


def rule_based_classifier(text):
    text = normalize_text(text)

    rules = [
        ("lift_elevator", ["lift", "elevator"]),
        ("parking", ["parking", "car", "vehicle"]),
        ("amenities", ["gym", "pool", "clubhouse"]),
        ("electrical", ["electric", "power", "socket", "wire", "voltage", "light", "fan", "switch", "meter"]),
        ("water_plumbing", ["tap", "pipe", "leak", "water", "drain", "plumb", "faucet"]),
        ("sewage", ["sewage", "drainage", "septic", "overflow", "gutter"]),
        ("cleaning", ["garbage", "trash", "clean", "sweep", "dirty", "waste"]),
        ("civil", ["wall", "ceiling", "paint", "crack", "tile", "door", "window", "road", "pavement"]),
    ]

    for category, keywords in rules:
        if any(keyword in text for keyword in keywords):
            return category

    return None


def predict_priority(text, category):
    normalized = normalize_text(text)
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

    if any(keyword in normalized for keyword in high_keywords):
        return "High"

    return "Low"


def load_dataset():
    df = pd.read_csv(DATASET_PATH)
    x_values = df["complaint_text"].astype(str).str.lower()
    y_values = df["category"].astype(str)
    return x_values, y_values


def train_models():
    x_values, y_values = load_dataset()

    x_train, x_test, y_train, y_test = train_test_split(
        x_values,
        y_values,
        test_size=0.2,
        random_state=42,
        stratify=y_values
    )

    vectorizer = TfidfVectorizer(
        ngram_range=(1, 2),
        stop_words="english"
    )

    x_train_vec = vectorizer.fit_transform(x_train)
    x_test_vec = vectorizer.transform(x_test)

    nb_model = MultinomialNB()
    svm_model = LinearSVC()
    lr_model = LogisticRegression(max_iter=1000)

    nb_model.fit(x_train_vec, y_train)
    svm_model.fit(x_train_vec, y_train)
    lr_model.fit(x_train_vec, y_train)

    return {
        "vectorizer": vectorizer,
        "x_train": x_train,
        "x_test": x_test,
        "y_train": y_train,
        "y_test": y_test,
        "x_train_vec": x_train_vec,
        "x_test_vec": x_test_vec,
        "nb_model": nb_model,
        "svm_model": svm_model,
        "lr_model": lr_model,
    }


def hybrid_predict(model, vectorizer, x_data):
    predictions = []

    for text in x_data:
        rule_result = rule_based_classifier(text)

        if rule_result:
            predictions.append(rule_result)
        else:
            vec = vectorizer.transform([normalize_text(text)])
            pred = model.predict(vec)[0]
            predictions.append(pred)

    return predictions


def predict_category(text, model_bundle=None, model_name="svm"):
    normalized = normalize_text(text)
    rule_result = rule_based_classifier(normalized)
    if rule_result:
        return rule_result

    bundle = model_bundle or train_models()
    model_key = {
        "nb": "nb_model",
        "naive_bayes": "nb_model",
        "svm": "svm_model",
        "logistic_regression": "lr_model",
        "lr": "lr_model",
    }.get(model_name, "svm_model")

    model = bundle[model_key]
    vectorizer = bundle["vectorizer"]
    vec = vectorizer.transform([normalized])
    return model.predict(vec)[0]


def predict_complaint(text, model_bundle=None, model_name="svm"):
    category = predict_category(text, model_bundle=model_bundle, model_name=model_name)
    priority = predict_priority(text, category)
    return {"category": category, "priority": priority}


def run_evaluation():
    bundle = train_models()
    vectorizer = bundle["vectorizer"]
    x_test = bundle["x_test"]
    y_test = bundle["y_test"]
    x_train_vec = bundle["x_train_vec"]
    y_train = bundle["y_train"]
    svm_model = bundle["svm_model"]

    nb_pred = hybrid_predict(bundle["nb_model"], vectorizer, x_test)
    svm_pred = hybrid_predict(bundle["svm_model"], vectorizer, x_test)
    lr_pred = hybrid_predict(bundle["lr_model"], vectorizer, x_test)

    print("Naive Bayes Accuracy:", accuracy_score(y_test, nb_pred))
    print("SVM Accuracy:", accuracy_score(y_test, svm_pred))
    print("Logistic Regression Accuracy:", accuracy_score(y_test, lr_pred))

    models = {
        "Naive Bayes": nb_pred,
        "Logistic Regression": lr_pred,
        "SVM": svm_pred
    }

    for name, pred in models.items():
        print(f"\n--- Detailed Report ({name}) ---")
        print(classification_report(y_test, pred))

    print("\n--- Confusion Matrix (SVM) ---")
    print(confusion_matrix(y_test, svm_pred))

    cv_scores = cross_val_score(svm_model, x_train_vec, y_train, cv=5)
    print("\n--- Cross Validation (SVM) ---")
    print("CV Accuracy:", cv_scores.mean())


def main():
    if len(sys.argv) > 1:
        complaint_text = " ".join(sys.argv[1:]).strip()
        if not complaint_text:
            raise ValueError("Complaint text is required")

        print(json.dumps(predict_complaint(complaint_text, model_name="svm")))
        return

    run_evaluation()



if __name__ == "__main__":
    main()
