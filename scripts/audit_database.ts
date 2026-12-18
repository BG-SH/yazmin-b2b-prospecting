
import { db } from "../src/database/database.js";

try {
    console.log("\n========== DATABASE QUALITY AUDIT ==========\n");

    const summary = db.prepare(`
        SELECT
            COUNT(*) AS total,
            COUNT(name) AS with_name,
            COUNT(address) AS with_address,
            COUNT(city) AS with_city,
            COUNT(phone) AS with_phone,
            COUNT(website) AS with_website,
            COUNT(email) AS with_email,
            COUNT(latitude) AS with_latitude,
            COUNT(longitude) AS with_longitude,
            COUNT(osm_id) AS with_osm_id
        FROM businesses
    `).get();

    console.log("GENERAL DATA COMPLETENESS:");
    console.table(summary);

    console.log("\nCOMMERCIAL CATEGORIES:");
    console.table(
        db.prepare(`
            SELECT commercial_category, COUNT(*) AS total
            FROM businesses
            GROUP BY commercial_category
        `).all()
    );

    console.log("\nBUSINESSES BY CATEGORY:");
    console.table(
        db.prepare(`
            SELECT category, COUNT(*) AS total
            FROM businesses
            GROUP BY category
        `).all()
    );

    console.log("\nBUSINESSES BY REVIEW STATUS:");
    console.table(
        db.prepare(`
            SELECT status, COUNT(*) AS total
            FROM businesses
            GROUP BY status
        `).all()
    );

    console.log("\nDEDUPLICATION STATUS:");
    console.table(
        db.prepare(`
            SELECT deduplication_status, COUNT(*) AS total
            FROM businesses
            GROUP BY deduplication_status
        `).all()
    );

    console.log("\nOSM ELEMENT TYPES:");
    console.table(
        db.prepare(`
            SELECT
                CASE
                    WHEN osm_id LIKE 'node/%' THEN 'node'
                    WHEN osm_id LIKE 'way/%' THEN 'way'
                    ELSE 'other'
                END AS element_type,
                COUNT(*) AS total
            FROM businesses
            GROUP BY element_type
        `).all()
    );

    console.log("\nRECORDS MISSING IMPORTANT INFORMATION:");
    console.table(
        db.prepare(`
            SELECT
                id,
                name,
                category,
                city,
                phone,
                website,
                email,
                status
            FROM businesses
            WHERE name IS NULL
               OR address IS NULL
               OR city IS NULL
            ORDER BY id
        `).all()
    );

} catch (error) {
    console.error("Database audit failed:", error);
} finally {
    db.close();
}