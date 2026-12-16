
import fs from "node:fs";
import { parse } from "csv-parse/sync";
import { z } from "zod";

import { BusinessSchema } from "../models/business.js";
import { BusinessRepository } from "../database/business.repository.js";

interface OSMCsvRow {
    osm_id: string;
    name: string;
    category: string;
    address: string;
    street: string;
    house_number: string;
    city: string;
    postcode: string;
    state: string;
    county: string;
    phone: string;
    website: string;
    email: string;
    latitude: string;
    longitude: string;
    source: string;
    source_url: string;
}

interface ImportResults {
    total: number;
    created: number;
    duplicates: number;
    possibleDuplicates: number;
    invalid: number;
}

export class OSMImporter {

    private repository = new BusinessRepository();

    private normalizeWebsite(website: string): string | undefined {

        if (!website)
            return undefined;

        const normalized = /^https?:\/\//i.test(website)
            ? website
            : `https://${website}`;

        return z.string().url().safeParse(normalized).success
            ? normalized
            : undefined;

    }

    private normalizeEmail(email: string): string | undefined {

        if (!email)
            return undefined;

        return z.string().email().safeParse(email).success
            ? email
            : undefined;

    }

    private parseCoordinate(value: string): number | undefined {

        if (!value)
            return undefined;

        const coordinate = Number(value);

        return Number.isFinite(coordinate)
            ? coordinate
            : undefined;

    }

    importFromCsv(filePath: string): ImportResults {

        if (!fs.existsSync(filePath)) {
            throw new Error(`CSV file not found: ${filePath}`);
        }

        const csvContent = fs.readFileSync(filePath, "utf-8");

        const records = parse(csvContent, {
            columns: true,
            skip_empty_lines: true,
            bom: true,
            trim: true
        }) as OSMCsvRow[];

        const results: ImportResults = {
            total: records.length,
            created: 0,
            duplicates: 0,
            possibleDuplicates: 0,
            invalid: 0
        };

        for (const row of records) {

            try {

                const streetAddress = [
                    row.house_number,
                    row.street
                ].filter(Boolean).join(" ");

                const address = row.address || [
                    streetAddress,
                    row.city,
                    row.postcode
                ].filter(Boolean).join(", ");

                const businessData = {
                    osmId: row.osm_id || undefined,

                    name: row.name || undefined,
                    category: row.category,

                    address: address || undefined,
                    street: row.street || undefined,
                    houseNumber: row.house_number || undefined,
                    postcode: row.postcode || undefined,

                    city: row.city || undefined,

                    latitude: this.parseCoordinate(row.latitude),
                    longitude: this.parseCoordinate(row.longitude),

                    state: row.state || "TX",
                    county: row.county || "Dallas",

                    phone: row.phone || undefined,
                    website: this.normalizeWebsite(row.website),
                    email: this.normalizeEmail(row.email),

                    source: row.source,
                    sourceUrl: row.source_url || undefined,

                    emailStatus: this.normalizeEmail(row.email)
                        ? "format_valid"
                        : "not_found"
                };

                const validation = BusinessSchema.safeParse(businessData);

                if (!validation.success) {

                    results.invalid++;

                    console.error(
                        `Invalid OSM record ${row.osm_id}:`,
                        validation.error.issues
                    );

                    continue;

                }

                const creation = this.repository.create(validation.data);

                switch (creation.outcome) {

                    case "created":
                        results.created++;
                        break;

                    case "duplicate":
                        results.duplicates++;
                        break;

                    case "possible_duplicate":
                        results.possibleDuplicates++;
                        break;

                }

            } catch (error) {

                results.invalid++;

                console.error(
                    `Error importing OSM record ${row.osm_id}:`,
                    error
                );

            }

        }

        return results;

    }

}