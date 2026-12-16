export class BusinessNormalizer {

    static normalizePhone(phone?: string): string | null {

        if (!phone)
            return null;

        const normalized = phone.replace(/\D/g, "");

        return normalized.length > 0 ? normalized : null;

    }

    static normalizeWebsite(website?: string): string | null {

        if (!website)
            return null;

        try {

            const url = new URL(
                website.startsWith("http")
                ? website
                : `https://${website}`
            );

            return url.hostname
                .toLowerCase()
                .replace(/^www\./, "");

        } catch {

            return null;

        }

    }

    static normalizeName(name: string): string {

        return name
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]/g, "");

    }

    static normalizeAddress(address?: string): string | null {

        if (!address)
            return null;

        return address
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]/g, "");

    }

    static normalizeNameAddress(
        name?: string,
        address?: string
    ): string | null {

        if (!name || !address)
            return null;

        const normalizedName = this.normalizeName(name);
        const normalizedAddress = this.normalizeAddress(address);

        if (!normalizedName || !normalizedAddress)
            return null;

        return `${normalizedName}_${normalizedAddress}`;

    }

}