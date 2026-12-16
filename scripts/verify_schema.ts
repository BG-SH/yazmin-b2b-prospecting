
import { db } from "../src/database/database.js";
import { initializeDatabase } from "../src/database/schema.js";

initializeDatabase();

const columns = db.pragma("table_info(businesses)") as {
    name: string;
    type: string;
    notnull: number;
}[];

console.log("\n========== SCHEMA VERIFICATION ==========");

console.table(
    columns.filter(column =>
        column.name === "name" ||
        column.name === "city" ||
        column.name === "osm_id"
    )
);

const indexes = db.pragma("index_list(businesses)");

console.log("\n========== DATABASE INDEXES ==========");
console.table(indexes);

const total = db.prepare(`
    SELECT COUNT(*) AS total
    FROM businesses
`).get() as { total: number };

console.log("Total businesses:", total.total);

console.log("\n========== OSM DATA AUDIT ==========");

const audit = db.prepare(`
    SELECT
        COUNT(*) AS total,
        COUNT(osm_id) AS with_osm_id,
        COUNT(name) AS with_name,
        COUNT(address) AS with_address,
        COUNT(phone) AS with_phone,
        COUNT(website) AS with_website,
        COUNT(email) AS with_email,
        COUNT(latitude) AS with_latitude,
        COUNT(longitude) AS with_longitude
    FROM businesses
`).get();

console.table(audit);

db.close();