import { db } from "../src/database/database.js";
import { BusinessRepository } from "../src/database/business.repository.js";
import { CommercialClassifier } from "../src/services/commercial-classifier.js";

try {
    const repository = new BusinessRepository();

    const businesses = db.prepare(`
        SELECT id, name, category
        FROM businesses
        ORDER BY id
    `).all() as {
        id: number;
        name: string | null;
        category: "body_shop" | "collision_repair";
    }[];

    const update = db.transaction(() => {
        for (const business of businesses) {
            const commercialCategory = CommercialClassifier.classify({
                name: business.name ?? undefined,
                category: business.category
            });

            repository.updateCommercialCategory(
                business.id,
                commercialCategory
            );
        }
    });

    update();

    console.log("\n========== CLASSIFICATION RESULTS ==========\n");
    console.table(
        db.prepare(`
            SELECT commercial_category, COUNT(*) AS total
            FROM businesses
            GROUP BY commercial_category
            ORDER BY total DESC
        `).all()
    );

    console.log("\nTotal businesses classified:", businesses.length);

} catch (error) {
    console.error("Business classification failed:", error);
} finally {
    db.close();
}