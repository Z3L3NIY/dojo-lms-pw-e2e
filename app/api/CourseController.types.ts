/** What tests send. The app fills in defaults for the optional fields. */
export type CourseData = {
    title: string;
    description?: string;
    category?: string;
    published?: boolean;
};

/** The catalog's query parameters, in the order they're sent. A name can repeat. */
export type CatalogQuery = [name: "q" | "category", value: string][];

/** A course as the admin reads it. */
export type AdminCourse = {
    id: string;
    title: string;
    description: string;
    category: string;
    published: 0 | 1;
};

/** The parts of a published course's public details that tests use. */
export type CourseDetails = {
    /** Published chapters only, in the course's order. */
    chapters: { id: string; title: string }[];
};
