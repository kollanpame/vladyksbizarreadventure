import csv
import json

INPUT_FILE = "maps_takeout_12_2026/Save/gda&more.csv"  # Заміни на точну назву твого файлу з Takeout
OUTPUT_CSV = "ready_for_db.csv"
OUTPUT_JSON = "locations.json"

locations = []

with open(INPUT_FILE, mode="r", encoding="utf-8-sig") as f:
    reader = csv.DictReader(f)
    idx = 1
    for row in reader:
        title = (row.get("Title") or "").strip()
        url = (row.get("URL") or "").strip()
        
        # Пропускаємо порожні або технічні рядки без назви
        if not title or not url:
            continue
            
        raw_note = (row.get("Note") or row.get("Comment") or "").strip()
        
        locations.append({
            "id": idx,
            "title": title,
            "category": "vibe",        # Значення за замовчуванням: warm | walk | vibe | culture
            "district": "Gdańsk",      # Можна уточнити пізніше
            "duration": "~1.5 год",
            "note": raw_note if raw_note else "Збережене місце у Гданську",
            "mapsUrl": url,
            "is_active": "TRUE"
        })
        idx += 1

# 1. Зберігаємо чистий CSV для імпорту в Google Sheets або Supabase
fieldnames = ["id", "title", "category", "district", "duration", "note", "mapsUrl", "is_active"]
with open(OUTPUT_CSV, mode="w", encoding="utf-8", newline="") as f:
    writer = csv.DictWriter(f, fieldnames=fieldnames)
    writer.writeheader()
    writer.writerows(locations)

# 2. Зберігаємо JSON (про всяк випадок)
with open(OUTPUT_JSON, mode="w", encoding="utf-8") as f:
    json.dump(locations, f, ensure_ascii=False, indent=2)

print(f"Готово! Оброблено локацій: {len(locations)}")