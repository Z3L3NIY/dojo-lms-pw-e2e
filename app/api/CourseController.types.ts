/** What tests send. The app fills in defaults for the optional fields. */
export type CourseData = {
    title: string;
    description?: string;
    category?: string;
    published?: boolean;
};
