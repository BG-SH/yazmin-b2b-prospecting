import { z } from "zod";

export const BusinessSchema = z.object({
    name: z.string().min(1).optional(),

    category: z.enum([
        "body_shop",
        "collision_repair"
    ]),

    commercialCategory: z.enum([
        "collision_center",
        "auto_body_shop",
        "general_auto_repair",
        "tire_shop",
        "other_automotive",
        "unclassified"
    ]).default("unclassified"),

    address: z.string().optional(),

    street: z.string().optional(),

    houseNumber: z.string().optional(),

    postcode: z.string().optional(),

    city: z.string().min(1).optional(),

    latitude: z.number().finite().optional(),

    longitude: z.number().finite().optional(),

    state: z.string().default("TX"),

    county: z.string().default("Dallas"),

    phone: z.string().optional(),

    website: z.string().url().optional(),

    email: z.string().email().optional(),

    source: z.string().min(1),

    sourceUrl: z.string().url().optional(),

    osmId: z.string().min(1).optional(),

    emailStatus: z.enum([
        "not_found",
        "format_valid",
        "manually_verified"
    ]).default("not_found"),

    status: z.enum([
        "pending_review",
        "approved",
        "rejected"
    ]).default("pending_review"),

    createdAt: z.string().datetime().default(
        () => new Date().toISOString()
    )

});

export type Business = z.infer<typeof BusinessSchema>;

// Estado de deduplicación
export type DeduplicationStatus =
    | "unique"
    | "possible_duplicate";

// Resultado de la búsqueda de duplicados
export type DuplicateMatchType = 
    | "phone"
    | "website"
    | "name_address";