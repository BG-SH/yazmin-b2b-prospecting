import { db } from "../src/database/database.js";
import { CommercialClassifier } from "../src/services/commercial-classifier.js";

try {
    const businesses = db.prepare(`
        SELECT *
        FROM businesses
        ORDER BY id
    `).all() as any[];

    console.log("\n========== COMMERCIAL CLASSIFIER TEST ==========\n");

    for (const business of businesses) {
        const commercialCategory = CommercialClassifier.classify({
            name: business.name ?? undefined,
            category: business.category,
        });

        console.log({
            id: business.id,
            name: business.name,
            originalCategory: business.category,
            suggestedCategory: commercialCategory
        });
    }

} catch (error) {
    console.error("Classifier test failed:", error);
} finally {
    db.close();
}