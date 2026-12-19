"""Extract a lightweight, attributed basemap from an OpenStreetMap XML export."""
import json
from pathlib import Path
import sys
import xml.etree.ElementTree as ET

root = ET.parse(sys.argv[1]).getroot()
nodes = {
    node.attrib["id"]: [round(float(node.attrib[key]), 6) for key in ("lon", "lat")]
    for node in root.findall("node")
}
features = []
for way in root.findall("way"):
    tags = {tag.attrib["k"]: tag.attrib["v"] for tag in way.findall("tag")}
    refs = [node.attrib["ref"] for node in way.findall("nd")]
    if len(refs) < 2 or any(ref not in nodes for ref in refs):
        continue
    points = [nodes[ref] for ref in refs]
    closed = len(refs) > 3 and refs[0] == refs[-1]
    if tags.get("natural") == "water" and closed:
        kind, geometry = "water", {"type": "Polygon", "coordinates": [points]}
    elif tags.get("waterway") in {"river", "stream", "canal", "ditch"}:
        kind, geometry = "stream", {"type": "LineString", "coordinates": points}
    elif closed and tags.get("landuse") in {"forest", "grass", "farmland", "orchard", "meadow"}:
        kind, geometry = "field", {"type": "Polygon", "coordinates": [points]}
    elif tags.get("highway") in {"primary", "secondary", "tertiary", "residential", "unclassified", "service", "living_street", "pedestrian"}:
        kind = "main" if tags["highway"] in {"primary", "secondary", "tertiary"} else "road"
        geometry = {"type": "LineString", "coordinates": points}
    else:
        continue
    features.append({
        "type": "Feature",
        "properties": {"kind": kind, "name": tags.get("name", "")},
        "geometry": geometry,
    })
order = ["field", "water", "stream", "road", "main"]
features.sort(key=lambda feature: order.index(feature["properties"]["kind"]))
basemap = {"type": "FeatureCollection", "attribution": "© OpenStreetMap contributors", "features": features}
Path(sys.argv[2]).write_text(json.dumps(basemap, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
