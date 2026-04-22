import pandas as pd
import matplotlib.pyplot as plt
from sklearn.metrics import ConfusionMatrixDisplay
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.linear_model import LogisticRegression
from sklearn.svm import LinearSVC
from sklearn.metrics import accuracy_score, classification_report

# -------------------- LOAD DATA --------------------
df = pd.read_csv("dataset_2.csv")

def normalize_text(text):
    import re
    text = str(text).lower().strip()
    text = re.sub(r"[^\w\s]", " ", text)
    text = re.sub(r"\s+", " ", text)
    return text

df["complaint_text"] = df["complaint_text"].apply(normalize_text)

X = df["complaint_text"]
y = df["category"]

# -------------------- SPLIT --------------------
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

# -------------------- TF-IDF --------------------
vectorizer = TfidfVectorizer(ngram_range=(1, 2), stop_words="english")
X_train_vec = vectorizer.fit_transform(X_train)
X_test_vec = vectorizer.transform(X_test)

# -------------------- MODELS --------------------
models = {
    "Naive Bayes": MultinomialNB(),
    "Logistic Regression": LogisticRegression(max_iter=1000),
    "SVM": LinearSVC()
}

results = {}
reports = {}

# -------------------- TRAIN --------------------
for name, model in models.items():
    model.fit(X_train_vec, y_train)
    preds = model.predict(X_test_vec)

    acc = accuracy_score(y_test, preds)
    results[name] = acc
    reports[name] = classification_report(y_test, preds, output_dict=True)

    # -------------------- CONFUSION MATRIX --------------------
    if name == "SVM":
        plt.figure()
        ConfusionMatrixDisplay.from_predictions(y_test, preds)
        plt.title("Confusion Matrix (SVM)")
        plt.savefig("confusion_matrix.png")
        plt.close()

# -------------------- ACCURACY GRAPH --------------------
plt.figure()
plt.bar(results.keys(), results.values())
plt.title("Model Accuracy Comparison")
plt.xlabel("Models")
plt.ylabel("Accuracy")
plt.savefig("accuracy_comparison.png")
plt.close()

# -------------------- PRECISION / RECALL / F1 --------------------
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
    plt.savefig(f"{metric}_comparison.png")
    plt.close()

# -------------------- CATEGORY DISTRIBUTION --------------------
plt.figure()
df["category"].value_counts().plot(kind="bar")
plt.title("Complaint Category Distribution")
plt.xlabel("Category")
plt.ylabel("Count")
plt.savefig("category_distribution.png")
plt.close()

# -------------------- PRIORITY DISTRIBUTION --------------------
if "priority" in df.columns:
    plt.figure()
    df["priority"].value_counts().plot(kind="bar")
    plt.title("Priority Distribution")
    plt.xlabel("Priority")
    plt.ylabel("Count")
    plt.savefig("priority_distribution.png")
    plt.close()

# -------------------- OCR / PLATE DETECTION VISUAL --------------------
# (Simulated since OCR is not train-based)

plates = ["Valid Plates", "Invalid Plates"]
counts = [80, 20]  # you can adjust based on your results

plt.figure()
plt.bar(plates, counts)
plt.title("Vehicle Plate Detection Results")
plt.xlabel("Type")
plt.ylabel("Count")
plt.savefig("plate_detection.png")
plt.close()

print("✅ All graphs generated successfully!")