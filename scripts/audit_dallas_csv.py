
import csv
import re
import unicodedata

from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import urlsplit


CSV_PATH = Path("data/exports/dallas_businesses.csv")


def normalize(value):
    if not value:
        return ""

    value = unicodedata.normalize("NFD", value.lower())

    value = "".join(
        char for char in value
        if unicodedata.category(char) != "Mn"
    )

    return re.sub(r"[^a-z0-9]", "", value)


def normalize_phone(value):
    if not value:
        return ""

    digits = re.sub(r"\D", "", value)

    return digits if len(digits) >= 7 else ""


def normalize_website(value):
    if not value:
        return ""

    value = value.strip().lower()

    if not value:
        return ""

    if "://" not in value:
        value = "https://" + value

    try:
        hostname = urlsplit(value).hostname

        if not hostname:
            return ""

        hostname = hostname.removeprefix("www.")

        return hostname

    except ValueError:
        return ""


def get_element_type(business):
    return business["osm_id"].split("/")[0]


def find_duplicate_groups(businesses, key_function):
    groups = defaultdict(list)

    for business in businesses:
        key = key_function(business)

        if key:
            groups[key].append(business)

    return {
        key: records
        for key, records in groups.items()
        if len(records) > 1
    }


def print_groups(title, groups):
    print(f"\n{title}")
    print("Duplicate groups:", len(groups))

    for key, records in list(groups.items())[:15]:
        element_types = {
            get_element_type(record)
            for record in records
        }

        cross_type = len(element_types) > 1

        print("\nMatch:", key)
        print("Records:", len(records))
        print("Node/Way match:", cross_type)

        for record in records:
            print(
                " -",
                record["osm_id"],
                "|",
                record["name"],
                "| City:", record["city"],
                "| Street:", record["street"],
                "| Number:", record["house_number"],
                "| Postcode:", record["postcode"],
                "| Lat:", record["latitude"],
                "| Lon:", record["longitude"]
            )

    if len(groups) > 15:
        print("\nOnly the first 15 groups are displayed.")


def main():

    with open(
        CSV_PATH,
        encoding="utf-8-sig",
        newline=""
    ) as file:

        businesses = list(csv.DictReader(file))

    categories = Counter()
    element_types = Counter()

    named = 0
    with_address = 0
    with_phone = 0
    with_website = 0
    with_email = 0

    for business in businesses:

        categories[business["category"]] += 1

        element_types[get_element_type(business)] += 1

        if business["name"]:
            named += 1

        if business["street"] or business["address"]:
            with_address += 1

        if business["phone"]:
            with_phone += 1

        if business["website"]:
            with_website += 1

        if business["email"]:
            with_email += 1

    phone_groups = find_duplicate_groups(
        businesses,
        lambda b: normalize_phone(b["phone"])
    )

    website_groups = find_duplicate_groups(
        businesses,
        lambda b: normalize_website(b["website"])
    )

    address_groups = find_duplicate_groups(
        businesses,
        lambda b: (
            normalize(b["name"]),
            normalize(b["street"]),
            normalize(b["house_number"]),
            normalize(b["city"])
        ) if all([
            normalize(b["name"]),
            normalize(b["street"]),
            normalize(b["house_number"]),
            normalize(b["city"])
        ]) else None
    )

    print("\n========== DATA QUALITY AUDIT ==========")

    print("Total records:", len(businesses))

    print("\nCategories:")
    for category, count in categories.items():
        print(f"{category}: {count}")

    print("\nOSM element types:")
    for element_type, count in element_types.items():
        print(f"{element_type}: {count}")

    print("\nData completeness:")
    print("With name:", named)
    print("With address:", with_address)
    print("With phone:", with_phone)
    print("With website:", with_website)
    print("With email:", with_email)

    print_groups("========== PHONE MATCHES ==========", phone_groups)

    print_groups("========== WEBSITE MATCHES ==========", website_groups)

    print_groups("========== NAME + ADDRESS MATCHES ==========", address_groups)


if __name__ == "__main__":
    main()