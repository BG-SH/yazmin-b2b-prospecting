import type { Business } from "../models/business.js";

export class CommercialClassifier {

    static classify(business: Pick<Business, "name" | "category">
    ): Business["commercialCategory"] {

        const name = business.name?.toLowerCase() ?? "";

        // Collision centers
        if (
            /collision|crash champions|crash repair/.test(name)
        ) {
            return "collision_center";
        }

        // Auto body shops
        if (
            /auto body|body shop|body repair|paint and body|collision and paint/.test(name)
        ) {
            return "auto_body_shop";
        }

        // Tire shops
        if (
            /tire|tyre|tires|wheels/.test(name)
        ) {
            return "tire_shop";
        }

        // General auto repair
        if (
            /auto repair|automotive repair|mechanic|car repair|brake service|brakes plus|oil change|automotive/.test(name)
        ) {
            return "general_auto_repair";
        }

        // Other automotive businesses
        if (
            /automotive|auto service|car service|vehicle service/.test(name)
        ) {
            return "other_automotive";
        }

        return "unclassified";
    }
}