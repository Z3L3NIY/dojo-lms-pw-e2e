/** What tests send. The app fills in defaults for the optional fields. */
export type ChapterData = {
    title: string;
    notes?: string;
    video_url?: string;
    homework?: string;
    published?: boolean;
};

/** The parts of a lesson, as its reader sees it, that tests use. */
export type Lesson = {
    read: boolean;
    submission: { id: string } | null;
    exercises: { id: string; passed: 0 | 1; saved_answer: string }[];
};
