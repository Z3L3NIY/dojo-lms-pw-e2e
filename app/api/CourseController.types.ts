/** What tests send. The app fills in defaults for the optional fields. */
export type CourseData = {
    title: string;
    description?: string;
    category?: string;
    published?: boolean;
};

/** The parts of a published course's public details that tests use. */
export type CourseDetails = {
    /** Published chapters only, in the course's order. */
    chapters: { id: string; title: string }[];
};
