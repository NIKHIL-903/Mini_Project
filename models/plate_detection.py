import json
import re
import sys
from pathlib import Path

from ocr import extract_text_candidates, normalize_plate_text


PLATE_PATTERN = re.compile(r"^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{3,4}$")


def extract_plate_number(image_path):
    candidates = extract_text_candidates(image_path)

    for candidate in candidates:
        normalized = normalize_plate_text(candidate)
        if PLATE_PATTERN.match(normalized):
            return normalized

    for candidate in candidates:
        normalized = normalize_plate_text(candidate)
        if len(normalized) >= 8 and any(char.isdigit() for char in normalized) and any(char.isalpha() for char in normalized):
            return normalized

    return None


def main():
    if len(sys.argv) < 2:
        raise ValueError("Image path is required")

    image_path = Path(sys.argv[1]).resolve()
    plate_number = extract_plate_number(str(image_path))
    print(json.dumps({"plate_number": plate_number}))


if __name__ == "__main__":
    main()
