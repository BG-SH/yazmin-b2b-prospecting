import { db } from "../src/database/database.js";

const clearDatabase = db.transaction(() => {

    db.prepare(`
        DELETE FROM businesses
    `).run();

    db.prepare(`
        DELETE FROM sqlite_sequence
        WHERE name = 'businesses'
    `).run();

});

clearDatabase();

const result = db.prepare(`
    SELECT COUNT(*) AS total
    FROM businesses
`).get() as { total: number };

console.log("Database cleanup completed.");
console.log("Remaining businesses:", result.total);

const columns = db.pragma("table_info(businesses)") as {
    name: string;
    notnull: number;
    type: string;
}[];

console.table(
    columns.filter(column =>
        column.name === "name" ||
        column.name === "city"
    )
);

db.close();