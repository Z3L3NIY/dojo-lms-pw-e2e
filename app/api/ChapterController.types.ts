/** What tests send. The app fills in defaults for the optional fields. */
export type ChapterData = {
    title: string;
    notes?: string;
    video_url?: string;
    homework?: string;
    published?: boolean;
};

/** The reader's homework in a lesson. */
export type Submission = {
    id: string;
    content: string;
    status: "PENDING" | "REVISION" | "ACCEPTED";
    /** The admin's comment, `""` without one. */
    feedback: string;
};

/** The parts of a lesson, as its reader sees it, that tests use. */
export type Lesson = {
    read: boolean;
    /** The chapters that the reader can open, in the course's order. */
    chapters: { id: string; title: string }[];
    submission: Submission | null;
    exercises: { id: string; passed: 0 | 1; saved_answer: string }[];
};
