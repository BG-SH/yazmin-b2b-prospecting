import Database from "better-sqlite3";
import path from "node:path";
import { fileURLToPath } from "node:url";

const currentDirectory = path.dirname(
    fileURLToPath(import.meta.url)
);

const databasePath = path.resolve(
    currentDirectory,
    "../../data/database/yazmin.db"
);

console.log("\nSQLite database connected:", databasePath);

// Exportar la conexión
export const db = new Database(databasePath);

//Activar clases foráneas
db.pragma("foreign_keys = ON");

//Mejora el manejo de concurrencia
db.pragma("journal_mode = WAL");