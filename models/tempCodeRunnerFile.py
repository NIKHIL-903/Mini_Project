import re
import pandas as pd
import matplotlib.pyplot as plt

from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.svm import LinearSVC
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix


# -------------------- LOAD DATA --------------------
DATASET_PATH = "dataset_2.csv"   # make sure path is correct

def normalize_text(text):
    text = str(text).lower().strip()
    text = re.sub(r"[^\w\s]", " ", text)
    text = re.sub(r"\s+", " ", text)
    return text


df = pd.read_csv(DATASET_PATH)
df["complaint_text"] = df["complaint_text"].apply(normalize_text)

X = df["complaint_text"]
y = df["category"]


# -------------------- TRAIN TEST SPLIT --------------------
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)


# -------------------- TF-IDF --------------------
vectorizer = TfidfVectorizer(
    ngram_range=(1, 2),
    stop_words="english",
    max_features=5000
)

X_train_vec = vectorizer.fit_transform(X_train)
X_test_vec = vectorizer.transform(X_test)


# -------------------- MODELS --------------------
models = {
    "Naive Bayes": MultinomialNB(),
    "Logistic Regression": LogisticRegression(max_iter=1000, class_weight="balanced"),
    "SVM": LinearSVC(class_weight="balanced")
}


# -------------------- TRAIN & EVALUATE --------------------
results = {}
reports = {}

for name, model in models.items():
    print(f"\n================ {name} ================\n")

    model.fit(X_train_vec, y_train)
    preds = model.predict(X_test_vec)

    acc = accuracy_score(y_test, preds)
    print("Accuracy:", acc)

    print("\nClassification Report:")
    report = classification_report(y_test, preds, output_dict=True)
    print(classification_report(y_test, preds))

    print("Confusion Matrix:")
    print(confusion_matrix(y_test, preds))

    # Cross validation
    cv = cross_val_score(model, X_train_vec, y_train, cv=5)
    print("Cross Validation Accuracy:", cv.mean())

    results[name] = acc
    reports[name] = report


# -------------------- PLOT ACCURACY --------------------
plt.figure()
plt.bar(results.keys(), results.values())
plt.title("Model Accuracy Comparison")
plt.xlabel("Models")
plt.ylabel("Accuracy")
plt.show()


# -------------------- PLOT PRECISION/RECALL/F1 --------------------
metrics = ["precision", "recall", "f1-score"]

for metric in metrics:
    values = []
    for model in reports:
        values.append(reports[model]["weighted avg"][metric])

    plt.figure()
    plt.bar(reports.keys(), values)
    plt.title(f"{metric.upper()} Comparison")
    plt.xlabel("Models")
    plt.ylabel(metric)
    plt.show()


# -------------------- CONFUSION MATRIX (SVM ONLY) --------------------
from sklearn.metrics import ConfusionMatrixDisplay

svm_model = models["SVM"]
svm_model.fit(X_train_vec, y_train)
svm_preds = svm_model.predict(X_test_vec)

ConfusionMatrixDisplay.from_predictions(y_test, svm_preds)
plt.title("Confusion Matrix - SVM")
plt.show()

import matplotlib.pyplot as plt

# ---- Your Results ----
models = ["Naive Bayes", "Logistic Regression", "SVM"]

accuracy = [0.8789, 0.90, 0.9474]
f1_scores = [0.87, 0.90, 0.95]

# ---- Bar Positions ----
x = range(len(models))
width = 0.35

# ---- Plot ----
plt.figure()

plt.bar([i - width/2 for i in x], accuracy, width, label="Accuracy")
plt.bar([i + width/2 for i in x], f1_scores, width, label="F1-Score")

# ---- Labels ----
plt.xlabel("Models")
plt.ylabel("Score")
plt.title("Accuracy vs F1-Score Comparison")

plt.xticks(x, models)
plt.legend()

plt.show()