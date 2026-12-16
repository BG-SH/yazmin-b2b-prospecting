
import path from "node:path";
import { fileURLToPath } from "node:url";

import { initializeDatabase } from "../src/database/schema.js";
import { db } from "../src/database/database.js";
import { OSMImporter } from "../src/services/osm-importer.js";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));

const csvPath = path.resolve(
    currentDirectory,
    "../data/exports/dallas_businesses.csv"
);

try {

    console.log("\n========== OSM IMPORT ==========\n");

    // Inicializar y verificar el esquema
    initializeDatabase();

    // Ejecutar importación
    const importer = new OSMImporter();

    const results = importer.importFromCsv(csvPath);

    console.log("\n========== IMPORT RESULTS ==========");

    console.table(results);

    console.log("\n========== DATABASE SUMMARY ==========");

    const total = db.prepare(`
        SELECT COUNT(*) AS total
        FROM businesses
    `).get() as { total: number };

    console.log("Total businesses in database:", total.total);

} catch (error) {

    console.error("OSM import failed:", error);

    process.exitCode = 1;

} finally {

    db.close();

}