import re
from contextlib import redirect_stderr, redirect_stdout
from io import StringIO


def normalize_plate_text(text):
    return re.sub(r"[^A-Z0-9]", "", str(text or "").upper())


def extract_text_candidates(image_path):
    try:
        import easyocr
    except Exception as error:
        raise RuntimeError(
            "EasyOCR is not installed. Install it to enable automatic number plate extraction."
        ) from error

    buffer = StringIO()
    with redirect_stdout(buffer), redirect_stderr(buffer):
        reader = easyocr.Reader(["en"], gpu=False, verbose=False)
        results = reader.readtext(image_path, detail=1)

    candidates = []
    for item in results:
        if len(item) >= 2:
            _, text = item[:2]
            normalized = normalize_plate_text(text)
            if normalized:
                candidates.append(normalized)

    return candidates
