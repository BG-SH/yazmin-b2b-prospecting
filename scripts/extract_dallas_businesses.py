
import json
import csv

from pathlib import Path

import osmium
from shapely.geometry import shape, Point, LineString, Polygon


PBF_PATH = Path("data/osm/texas-261209.osm.pbf")

BOUNDARY_PATH = Path("data/osm/dallas_county_boundary.geojson")

OUTPUT_PATH = Path("data/exports/dallas_businesses.csv")


class DallasBusinessExtractor(osmium.SimpleHandler):

    def __init__(self, boundary):

        super().__init__()

        self.boundary = boundary
        self.businesses = {}

        self.way_candidates = 0
        self.way_geometry_errors = 0
        self.way_inside = 0
        self.way_outside = 0

    def process_element(self, element, element_type):

        tags = element.tags

        is_car_repair = tags.get("shop") == "car_repair"

        is_body_repair = (
            tags.get("service:vehicle:body_repair") == "yes"
        )

        if not is_car_repair and not is_body_repair:
            return

        if element_type == "way":
            self.way_candidates += 1

        if element_type == "node":

            if not element.location.valid():
                return

            lon = element.location.lon
            lat = element.location.lat

        else:

            try:
                coordinates = [
                    (node.location.lon, node.location.lat)
                    for node in element.nodes
                    if node.location.valid()
                ]

                if len(coordinates) < 2:
                    raise ValueError("Way has insufficient valid coordinates")

                if len(coordinates) >= 4 and coordinates[0] == coordinates[-1]:
                    geometry = Polygon(coordinates)

                    if geometry.is_valid and not geometry.is_empty:
                        centroid = geometry.centroid
                    else:
                        centroid = LineString(coordinates).centroid
                else:
                    centroid = LineString(coordinates).centroid

                lon = centroid.x
                lat = centroid.y

            except Exception as error:
                if element_type == "way":
                    self.way_geometry_errors += 1
                    if self.way_geometry_errors <= 5:
                        print("Way geometry error:", element.id, error)
                return

        point = Point(lon, lat)

        if not self.boundary.covers(point):
            if element_type == "way":
                self.way_outside += 1
            return

        if element_type == "way":
            self.way_inside += 1

        business = {

            "osm_id": f"{element_type}/{element.id}",

            "name": tags.get("name"),

            "category": (
                "collision_repair"
                if is_body_repair
                else "body_shop"
            ),

            "address": tags.get("addr:full"),

            "street": tags.get("addr:street"),

            "house_number": tags.get("addr:housenumber"),

            "city": tags.get("addr:city"),

            "postcode": tags.get("addr:postcode"),

            "state": tags.get("addr:state", "TX"),

            "county": "Dallas",

            "phone": tags.get("phone") or tags.get("contact:phone"),

            "website": tags.get("website") or tags.get("contact:website"),

            "email": tags.get("email") or tags.get("contact:email"),

            "latitude": lat,

            "longitude": lon,

            "source": "openstreetmap",

            "source_url": (
                f"https://www.openstreetmap.org/{element_type}/{element.id}"
            )

        }

        self.businesses[business["osm_id"]] = business

    def node(self, node):
        self.process_element(node, "node")

    def way(self, way):
        self.process_element(way, "way")


def main():

    if not PBF_PATH.exists():
        raise FileNotFoundError(PBF_PATH)

    if not BOUNDARY_PATH.exists():
        raise FileNotFoundError(BOUNDARY_PATH)

    with open(BOUNDARY_PATH, encoding="utf-8") as file:

        boundary_data = json.load(file)

    boundary = shape(boundary_data["geometry"])

    print("Extracting Dallas County businesses...")

    extractor = DallasBusinessExtractor(boundary)

    extractor.apply_file(str(PBF_PATH), locations=True)

    print("\n========== WAY DIAGNOSTICS ==========")
    print("Ways matching our tags:", extractor.way_candidates)
    print("Way geometry errors:", extractor.way_geometry_errors)
    print("Ways outside Dallas:", extractor.way_outside)
    print("Ways inside Dallas:", extractor.way_inside)

    businesses = list(extractor.businesses.values())

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)

    if businesses:

        with open(
            OUTPUT_PATH,
            "w",
            newline="",
            encoding="utf-8-sig"
        ) as file:

            writer = csv.DictWriter(
                file,
                fieldnames=businesses[0].keys()
            )

            writer.writeheader()
            writer.writerows(businesses)

    print("\n========== RESULTS ==========")

    print("Total businesses:", len(businesses))

    print(
        "With phone:",
        sum(1 for b in businesses if b["phone"])
    )

    print(
        "With website:",
        sum(1 for b in businesses if b["website"])
    )

    print(
        "With email:",
        sum(1 for b in businesses if b["email"])
    )

    print("\nCSV exported:", OUTPUT_PATH)


if __name__ == "__main__":
    main()
