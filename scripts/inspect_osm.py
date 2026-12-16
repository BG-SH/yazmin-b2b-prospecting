
from pathlib import Path
from collections import Counter

import osmium


PBF_PATH = Path("data/osm/texas-261209.osm.pbf")


class InspectionHandler(osmium.SimpleHandler):

    def __init__(self):
        super().__init__()

        self.node_counts = Counter()
        self.way_counts = Counter()

    def inspect_tags(self, tags, counter):

        if tags.get("shop") == "car_repair":
            counter["shop=car_repair"] += 1

        if tags.get("service:vehicle:body_repair") == "yes":
            counter["body_repair=yes"] += 1

        if tags.get("service:vehicle:glass") == "yes":
            counter["vehicle_glass=yes"] += 1

    def node(self, node):
        self.inspect_tags(node.tags, self.node_counts)

    def way(self, way):
        self.inspect_tags(way.tags, self.way_counts)


def main():

    if not PBF_PATH.exists():
        raise FileNotFoundError(
            f"OSM file not found: {PBF_PATH}"
        )

    print("Starting Texas OSM inspection...")
    print("This may take several minutes.")

    handler = InspectionHandler()
    handler.apply_file(str(PBF_PATH))

    print("\n========== INSPECTION RESULTS ==========")

    print("\nNodes:")
    for tag, count in handler.node_counts.items():
        print(f"{tag}: {count}")

    print("\nWays:")
    for tag, count in handler.way_counts.items():
        print(f"{tag}: {count}")

    print("\nInspection completed.")


if __name__ == "__main__":
    main()
