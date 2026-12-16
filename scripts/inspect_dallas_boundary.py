
import json
from pathlib import Path

import osmium


PBF_PATH = Path("data/osm/texas-261209.osm.pbf")
OUTPUT_PATH = Path("data/osm/dallas_county_boundary.geojson")


class DallasBoundaryHandler(osmium.SimpleHandler):

    def __init__(self):
        super().__init__()
        self.matches = 0

    def area(self, area):

        tags = area.tags

        if (
            tags.get("boundary") == "administrative"
            and tags.get("name") == "Dallas County"
            and tags.get("admin_level") == "6"
        ):

            admin_level = tags.get("admin_level")

            print("\nAdministrative boundary found:")
            print("Name:", tags.get("name"))
            print("Admin level:", admin_level)
            print("Boundary:", tags.get("boundary"))

            if admin_level == "6":

                geojson_factory = osmium.geom.GeoJSONFactory()

                geometry = json.loads(
                    geojson_factory.create_multipolygon(area)
                )

                feature = {
                    "type": "Feature",
                    "properties": {
                        "name": tags.get("name"),
                        "admin_level": admin_level
                    },
                    "geometry": geometry
                }

                OUTPUT_PATH.parent.mkdir(
                    parents=True,
                    exist_ok=True
                )

                with open(
                    OUTPUT_PATH,
                    "w",
                    encoding="utf-8"
                ) as file:

                    json.dump(
                        feature,
                        file,
                        ensure_ascii=False
                    )

                self.matches += 1

                print("Dallas County boundary exported.")


def main():

    if not PBF_PATH.exists():
        raise FileNotFoundError(PBF_PATH)

    print("Searching for Dallas County boundary...")

    handler = DallasBoundaryHandler()

    handler.apply_file(str(PBF_PATH))

    print("\n========== RESULTS ==========")
    print("Matching county boundaries:", handler.matches)

    if handler.matches == 0:
        print("Dallas County boundary was not found.")
    else:
        print("Output:", OUTPUT_PATH)


if __name__ == "__main__":
    main()
