import { db } from "./database.js";
import type { Business } from "../models/business.js";
import { BusinessNormalizer } from "../services/business-normalizer.js";
import type { DeduplicationStatus, DuplicateMatchType } from "../models/business.js";

interface BusinessRow {

    id: number;
    name: string | null;
    category: string;
    address: string | null;
    street: string | null;
    house_number: string | null;
    postcode: string | null;
    city: string | null;
    latitude: number | null;
    longitude: number | null;
    state: string;
    county: string;
    phone: string | null;
    website: string | null;
    email: string | null;

    normalized_phone: string | null;
    normalized_website: string | null;
    normalized_name_address: string | null;

    deduplication_status: DeduplicationStatus;
    duplicate_of: number | null;

    source: string;
    source_url: string | null;
    osm_id: string | null;
    email_status: string;
    status: string;
    created_at: string;

    commercial_category: string;

}

interface DuplicateResult {

    status: "unique" | "duplicate" | "possible_duplicate";
    existingBusiness?: BusinessRow;
    matchedBy?: DuplicateMatchType;

}

interface BusinessCreationResult {

    id: number;
    outcome: "created" | "duplicate" | "possible_duplicate";
    matchedBy?: DuplicateMatchType;
    duplicateOf?: number;

}

export class BusinessRepository {

    private insertStatement = db.prepare(`
        INSERT INTO businesses (
        name,
        category,
        address,
        street,
        house_number,
        postcode,
        city,
        latitude,
        longitude,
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
        osm_id,
        email_status,
        status,
        created_at,

        commercial_category

        )
        VALUES (
        @name,
        @category,
        @address,
        @street,
        @houseNumber,
        @postcode,
        @city,
        @latitude,
        @longitude,
        @state,
        @county,
        @phone,
        @website,
        @email,

        @normalizedPhone,
        @normalizedWebsite,
        @normalizedNameAddress,

        @deduplicationStatus,
        @duplicateOf,

        @source,
        @sourceUrl,
        @osmId,
        @emailStatus,
        @status,
        @createdAt,

        @commercialCategory
        )
    `);

    private findAllStatement = db.prepare(`
        SELECT * FROM businesses ORDER BY id ASC
    `);

    findDuplicate(business: Business): DuplicateResult {

        const normalizedPhone = 
            BusinessNormalizer.normalizePhone(business.phone);

        const normalizedWebsite = 
            BusinessNormalizer.normalizeWebsite(business.website);

        const normalizedNameAddress =
            BusinessNormalizer.normalizeNameAddress(
                business.name,
                business.address
            );

        // 1. Coincidencia por nombre y dirección
        if (normalizedNameAddress) {

            const existing = db.prepare(`
                SELECT * FROM businesses
                WHERE normalized_name_address = ?
                LIMIT 1
            `).get(normalizedNameAddress) as BusinessRow | undefined;

            if (existing) {
                return {
                    status: "duplicate",
                    existingBusiness: existing,
                    matchedBy: "name_address"
                };
            }

        }

        // 2. Posible coincidencia por teléfono
        if (normalizedPhone) {

            const existing = db.prepare(`
                SELECT * FROM businesses
                WHERE normalized_phone = ?
                LIMIT 1
            `).get(normalizedPhone) as BusinessRow | undefined;

            if (existing) {
                return {
                    status: "possible_duplicate",
                    existingBusiness: existing,
                    matchedBy: "phone"
                };
            }

        }

        // 3. Posible coincidencia por sitio web
        if (normalizedWebsite) {

            const existing = db.prepare(`
                SELECT * FROM businesses
                WHERE normalized_website = ?
                LIMIT 1
            `).get(normalizedWebsite) as BusinessRow | undefined;

            if (existing) {
                return {
                    status: "possible_duplicate",
                    existingBusiness: existing,
                    matchedBy: "website"
                };
            }

        }

        

        return {
            status: "unique"
        };

    }

    create(business: Business): BusinessCreationResult {

        // Comprobar si el registro ya fue importado desde OSM
        if (business.osmId) {

            const existingBusiness = this.findByOsmId(business.osmId);

            if (existingBusiness) {

                console.log(
                    `OSM record already exists: ${business.osmId}`,
                    existingBusiness.name
                );

                return {
                    id: existingBusiness.id,
                    outcome: "duplicate"
                };

            }

        }

        // Comprobar si el negocio ya existe
        const duplicate = this.findDuplicate(business);

        if (duplicate.status === "duplicate" && 
            duplicate.existingBusiness) {

            console.log(
                `Duplicate detected by ${duplicate.matchedBy}:`,
                duplicate.existingBusiness.name
            );

            return {
                id: duplicate.existingBusiness.id,
                outcome: "duplicate",
                matchedBy: duplicate.matchedBy
            };

        }

        // Normalizar datos
        const normalizedPhone = 
            BusinessNormalizer.normalizePhone(business.phone);

        const normalizedWebsite = 
            BusinessNormalizer.normalizeWebsite(business.website);

        const normalizedNameAddress =
            BusinessNormalizer.normalizeNameAddress(
                business.name,
                business.address
            );

        const deduplicationStatus: DeduplicationStatus = 
            duplicate.status === "possible_duplicate"
                ? "possible_duplicate"
                : "unique";

        const duplicateOf = 
            duplicate.existingBusiness?.id ?? null;

        if (duplicate.status === "possible_duplicate") {

            console.log(
                `Possible duplicate detected by ${duplicate.matchedBy}:`,
                duplicate.existingBusiness?.name
            );

        }

        // Insertar negocio
        const result = this.insertStatement.run({

           ...business,

           name: business.name ?? null,
           address: business.address ?? null,
           street: business.street ?? null,
           houseNumber: business.houseNumber ?? null,
           postcode: business.postcode ?? null,
           city: business.city ?? null,
           latitude: business.latitude ?? null,
           longitude: business.longitude ?? null,
           phone: business.phone ?? null,
           website: business.website ?? null,
           email: business.email ?? null,
           sourceUrl: business.sourceUrl ?? null,
           osmId: business.osmId ?? null,
           commercialCategory: business.commercialCategory,

           normalizedPhone,
           normalizedWebsite,
           normalizedNameAddress,

           deduplicationStatus,
           duplicateOf

        });

        const id = Number(result.lastInsertRowid);

        if (duplicate.status === "possible_duplicate") {

            return {
                id,
                outcome: "possible_duplicate",
                matchedBy: duplicate.matchedBy,
                duplicateOf: duplicate.existingBusiness?.id
            };

        }

        return {
            id,
            outcome: "created"
        };

    }

    findByOsmId(osmId: string): BusinessRow | undefined {

        return db.prepare(`
            SELECT *
            FROM businesses
            WHERE osm_id = ?
            LIMIT 1
        `).get(osmId) as BusinessRow | undefined;

    }

    findAll() : BusinessRow[] {
        return this.findAllStatement.all() as BusinessRow[];
    }

    findByStatus(status: "pending_review" | "approved" | "rejected"): BusinessRow[] {

        return db.prepare(`
            SELECT * FROM businesses
            WHERE status = ?
            ORDER BY id ASC
        `).all(status) as BusinessRow[];

    }

    findByDeduplicationStatus(
        status: "unique" | "possible_duplicate"
    ): BusinessRow[] {

        return db.prepare(`
            SELECT * FROM businesses
            WHERE deduplication_status = ?
            ORDER BY id ASC
        `).all(status) as BusinessRow[];

    }

    findPendingReview(): BusinessRow[] {

        return this.findByStatus("pending_review");

    }

    findPossibleDuplicates(): BusinessRow[] {

        return this.findByDeduplicationStatus("possible_duplicate");

    }

    approve(id: number): boolean {

        const result = db.prepare(`
            UPDATE businesses
            SET status = 'approved'
            WHERE id = ?
              AND status = 'pending_review'
        `).run(id);

        return result.changes > 0;

    }

    reject(id: number): boolean {

        const result = db.prepare(`
            UPDATE businesses
            SET status = 'rejected'
            WHERE id = ?
              AND status = 'pending_review'
        `).run(id);

        return result.changes > 0;

    }

    count(): number {
        const result = db
            .prepare("SELECT COUNT(*) AS total FROM businesses")
            .get() as { total: number };

        return result.total;
    }

    updateCommercialCategory(
    id: number,
    commercialCategory: Business["commercialCategory"]
    ): void {
        db.prepare(`
            UPDATE businesses
            SET commercial_category = ?
            WHERE id = ?
        `).run(commercialCategory, id);
    }

}