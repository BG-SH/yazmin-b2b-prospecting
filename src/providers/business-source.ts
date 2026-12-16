import type { Business } from "../models/business.js";

export interface BusinessSearchCriteria {

    counties: string[];

    cities?: string[];

    categories: Business["category"][];

}

export interface BusinessSource {

    readonly name: string;

    discover(
        criteria: BusinessSearchCriteria
    ): Promise<Business[]>;

}