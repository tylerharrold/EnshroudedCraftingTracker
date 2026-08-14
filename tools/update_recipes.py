"""Download the complete crafting table from the Official Enshrouded Wiki.

The generated JavaScript assignment works both through a local web server and
when index.html is opened directly from disk.
"""

from __future__ import annotations

import json
import time
import urllib.parse
import urllib.request
from collections import OrderedDict
from pathlib import Path


API = "https://enshrouded.wiki.gg/api.php"
ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "data" / "recipes.js"
FIELDS = (
    "RecipeID,CraftedItem,CraftedQuantity,SourceItem,SourceQuantity,"
    "Crafter,Workshop,Workshop2,CraftingTime"
)


def fetch_page(offset: int, limit: int = 500) -> list[dict[str, str]]:
    query = urllib.parse.urlencode(
        {
            "action": "cargoquery",
            "tables": "Ingredients",
            "fields": FIELDS,
            "order_by": "RecipeID,SourceItem",
            "limit": limit,
            "offset": offset,
            "format": "json",
        }
    )
    request = urllib.request.Request(
        f"{API}?{query}",
        headers={"User-Agent": "EmberLedger/1.0 (local community crafting tracker)"},
    )
    with urllib.request.urlopen(request, timeout=45) as response:
        payload = json.load(response)
    return [entry["title"] for entry in payload.get("cargoquery", [])]


def as_int(value: str | None, fallback: int = 1) -> int:
    try:
        return max(1, int(float(value or fallback)))
    except (TypeError, ValueError):
        return fallback


def category_for(name: str, stations: list[str]) -> str:
    context = " ".join(stations).lower()
    lower = name.lower()
    if "seedling" in lower or "seedbed" in context:
        return "Farming"
    if any(word in context for word in ("cooking", "oven", "farmer")):
        return "Food"
    if any(word in context for word in ("alchemist", "alchemy", "laboratory", "mortar", "athanor", "grinding")):
        return "Alchemy"
    if any(word in context for word in ("blacksmith", "forge", "smelter", "blast furnace")):
        return "Smithing"
    if any(word in context for word in ("carpenter", "table saw")):
        return "Carpentry"
    if any(word in context for word in ("hunter", "drying rack", "tanning", "loom", "spindle", "spinning")):
        return "Hunting & Textiles"
    if any(word in context for word in ("collector", "ectoplasm")):
        return "Hollow Halls"
    if "bard" in context:
        return "Bard"
    if any(word in lower for word in (" block", "roof", "wall", "door", "window", "fence", "scaffold")):
        return "Building"
    return "Crafting"


def main() -> None:
    rows: list[dict[str, str]] = []
    offset = 0
    while True:
        page = fetch_page(offset)
        rows.extend(page)
        print(f"Fetched {len(rows)} ingredient rows")
        if len(page) < 500:
            break
        offset += len(page)
        time.sleep(0.15)

    grouped: OrderedDict[str, dict] = OrderedDict()
    for row in rows:
        recipe_id = row.get("RecipeID", "").strip()
        output_name = row.get("CraftedItem", "").strip()
        if not recipe_id or not output_name:
            continue
        if recipe_id not in grouped:
            stations = [
                value.strip()
                for value in (row.get("Crafter"), row.get("Workshop"), row.get("Workshop2"))
                if value and value.strip()
            ]
            grouped[recipe_id] = {
                "id": f"wiki-{recipe_id}",
                "name": output_name,
                "output": as_int(row.get("CraftedQuantity")),
                "stations": stations or ["Unknown"],
                "station": " + ".join(stations) if stations else "Unknown",
                "category": category_for(output_name, stations),
                "time": row.get("CraftingTime", "").strip() or "Instant",
                "ingredients": {},
                "source": "Official Enshrouded Wiki",
            }
        source = row.get("SourceItem", "").strip()
        if source:
            grouped[recipe_id]["ingredients"][source] = as_int(row.get("SourceQuantity"))

    recipes = sorted(grouped.values(), key=lambda item: (item["name"].lower(), item["id"]))
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "schemaVersion": 2,
        "source": "https://enshrouded.wiki.gg/wiki/Enshrouded_Wiki",
        "license": "CC BY-SA 4.0",
        "recipeCount": len(recipes),
        "ingredientRowCount": len(rows),
        "recipes": recipes,
    }
    OUTPUT.write_text(
        "window.EMBER_RECIPE_DATA = " + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8",
    )
    print(f"Wrote {len(recipes)} recipes to {OUTPUT}")


if __name__ == "__main__":
    main()
