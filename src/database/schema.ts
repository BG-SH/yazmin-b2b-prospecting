
import { db } from "./database.js";

export function initializeDatabase(): void {

    // Crear la tabla con la estructura actualizada
    db.exec(`
        CREATE TABLE IF NOT EXISTS businesses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,

            name TEXT,
            category TEXT NOT NULL,
            commercial_category TEXT NOT NULL DEFAULT 'unclassified',

            address TEXT,
            city TEXT,
            state TEXT NOT NULL DEFAULT 'TX',
            county TEXT NOT NULL DEFAULT 'Dallas',

            phone TEXT,
            website TEXT,
            email TEXT,

            normalized_phone TEXT,
            normalized_website TEXT,
            normalized_name_address TEXT,

            deduplication_status TEXT NOT NULL DEFAULT 'unique',
            duplicate_of INTEGER,

            source TEXT NOT NULL,
            source_url TEXT,
            osm_id TEXT,

            email_status TEXT NOT NULL DEFAULT 'not_found',
            status TEXT NOT NULL DEFAULT 'pending_review',

            created_at TEXT NOT NULL,

            FOREIGN KEY (duplicate_of) REFERENCES businesses(id)
        );
    `);

    
    // Reconstruir la tabla si name o city todavía tienen NOT NULL
    const currentColumns = db.pragma("table_info(businesses)") as {
        name: string;
        notnull: number;
    }[];

    const nameColumn = currentColumns.find(column => column.name === "name");
    const cityColumn = currentColumns.find(column => column.name === "city");

    if (nameColumn?.notnull === 1 || cityColumn?.notnull === 1) {

        db.pragma("foreign_keys = OFF");

        try {

            db.transaction(() => {

                db.exec(`
                    CREATE TABLE businesses_new (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,

                        name TEXT,
                        category TEXT NOT NULL,

                        address TEXT,
                        street TEXT,
                        house_number TEXT,
                        postcode TEXT,
                        city TEXT,
                        latitude REAL,
                        longitude REAL,
                        state TEXT NOT NULL DEFAULT 'TX',
                        county TEXT NOT NULL DEFAULT 'Dallas',

                        phone TEXT,
                        website TEXT,
                        email TEXT,

                        normalized_phone TEXT,
                        normalized_website TEXT,
                        normalized_name_address TEXT,

                        deduplication_status TEXT NOT NULL DEFAULT 'unique',
                        duplicate_of INTEGER,

                        source TEXT NOT NULL,
                        source_url TEXT,

                        email_status TEXT NOT NULL DEFAULT 'not_found',
                        status TEXT NOT NULL DEFAULT 'pending_review',

                        created_at TEXT NOT NULL,

                        FOREIGN KEY (duplicate_of) REFERENCES businesses_new(id)
                    );
                `);

                db.exec(`
                    INSERT INTO businesses_new (
                        id,
                        name,
                        category,
                        address,
                        city,
                        state,
                        county,
                        phone,
                        website,
                        email,
                        normalized_phone,
                        normalized_website,
                        normalized_name_address,
                        deduplication_status,
                        duplicate_of,
                        source,
                        source_url,
                        email_status,
                        status,
                        created_at
                    )
                    SELECT
                        id,
                        name,
                        category,
                        address,
                        city,
                        state,
                        county,
                        phone,
                        website,
                        email,
                        normalized_phone,
                        normalized_website,
                        normalized_name_address,
                        deduplication_status,
                        duplicate_of,
                        source,
                        source_url,
                        email_status,
                        status,
                        created_at
                    FROM businesses;
                `);

                db.exec(`DROP TABLE businesses;`);
                db.exec(`ALTER TABLE businesses_new RENAME TO businesses;`);

            })();

        } finally {

            db.pragma("foreign_keys = ON");

        }

        console.log("Businesses table rebuilt successfully.");

    }

    // Obtener las columnas existentes
    const columns = db.pragma("table_info(businesses)") as {
        name: string;
    }[];

    const existingColumns = columns.map(column => column.name);

    // Agregar las columnas que todavía no existen
    const newColumns = [
        "normalized_phone",
        "normalized_website",
        "normalized_name_address",
        "deduplication_status",
        "duplicate_of",
        "osm_id",
        "street",
        "house_number",
        "postcode",
        "latitude",
        "longitude",
        "commercial_category"
    ];

    for (const column of newColumns) {

        if (!existingColumns.includes(column)) {

            if (column === "deduplication_status") {

                db.exec(`
                    ALTER TABLE businesses
                    ADD COLUMN deduplication_status TEXT NOT NULL DEFAULT 'unique';
                `);

            } else if (column === "duplicate_of") {

                db.exec(`
                    ALTER TABLE businesses
                    ADD COLUMN duplicate_of INTEGER REFERENCES businesses(id);
                `);

            } else if (column === "latitude" || column === "longitude") {

                db.exec(`
                    ALTER TABLE businesses
                    ADD COLUMN ${column} REAL;
                `);

            } else if (column === "commercial_category") {

                db.exec(`
                    ALTER TABLE businesses
                    ADD COLUMN commercial_category TEXT NOT NULL DEFAULT 'unclassified'
                `);

            } else {

                db.exec(`
                    ALTER TABLE businesses
                    ADD COLUMN ${column} TEXT;
                `);

            }

            console.log(`Column added: ${column}`);

        }

    }

    // Crear índice único para los identificadores de OSM

    db.exec(`
        CREATE UNIQUE INDEX IF NOT EXISTS idx_businesses_osm_id
        ON businesses(osm_id)
        WHERE osm_id IS NOT NULL;
    `);

    console.log("Database schema initialized");

}