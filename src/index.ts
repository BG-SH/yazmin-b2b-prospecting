import { BusinessSchema } from "./models/business.js";
import { initializeDatabase } from "./database/schema.js";
import { BusinessRepository } from "./database/business.repository.js";
import { db } from "./database/database.js";

console.log("=======================");
console.log(" YAZMIN B2B PROSPECTING ");
console.log("=======================");

// Initialize database
initializeDatabase();

const businessRepository = new BusinessRepository();

// Test businesses
const testBusinesses = [

    // 1. New business
    {
        name: "Dallas Collision Experts",
        category: "collision_repair",
        address: "500 Oak Street",
        city: "Dallas",
        state: "TX",
        county: "Dallas",
        phone: "(214) 555-2222",
        website: "https://dallascollision.com",
        source: "manual_test"
    },

    //2. Possible duplicate: same phone
    {
        name: "Metro Auto Body",
        category: "body_shop",
        address: "800 Elm Street",
        city: "Dallas",
        state: "TX",
        county: "Dallas",
        phone: "(214) 555-2222",
        website: "https://metroautobody.com",
        source: "manual_test"
    },

    //3. Confirmed duplicate: same name and address
    {
        name: "Dallas Collision Experts",
        category: "collision_repair",
        address: "500 Oak Street",
        city: "Dallas",
        state: "TX",
        county: "Dallas",
        phone: "(214) 555-3333",
        website: "https://anotherwebsite.com",
        source: "manual_test"
    }

];
    
// Process test business
for (const testBusiness of testBusinesses) {

    // Validate business
    const result = BusinessSchema.safeParse(testBusiness);

    if (result.success) {
        const creationResult = businessRepository.create(result.data);

        console.log("\nBusiness processing result:");
        console.log(creationResult);

    } else {

        console.error("\nBusiness validation failed:");
        console.error(result.error.format());

    }

}

// Display stored businesses
console.log("\nTotal businesses:", businessRepository.count());
console.log("\nStored businesses:");
console.log(businessRepository.findAll());


const testReviewOperations = db.transaction(() => {

    const pendingBusinesses = businessRepository.findPendingReview();

    if (pendingBusinesses.length < 2) {
        throw new Error(
            "At least two pending businesses are required for this test."
        );
    }

    const firstBusiness = pendingBusinesses[0];
    const secondBusiness = pendingBusinesses[1];

    // Test approval
    const approved = businessRepository.approve(firstBusiness.id);

    console.log("Approval test:", approved);

    // Test rejection
    const rejected = businessRepository.reject(secondBusiness.id);

    console.log("Rejection test:", rejected);

    // Verify that an already reviewed business cannot be approved again
    const repeatedApproval = businessRepository.approve(firstBusiness.id);

    console.log("Repeated approval test:", repeatedApproval);

    if (!approved || !rejected || repeatedApproval) {
        throw new Error("Review operations test failed.");
    }

    // Force rollback so the database remains unchanged
    throw new Error("ROLLBACK_REVIEW_TEST");

});

try {

    testReviewOperations();

} catch (error) {

    if (
        error instanceof Error &&
        error.message === "ROLLBACK_REVIEW_TEST"
    ) {
        console.log("Review tests passed. Database changes rolled back.");
    } else {
        throw error;
    }

}
