import { quizExercise } from "@data";

/** Raw HTML that would change the page title if it ran. The app must show it as typed. */
export const rawHtml = {
    script: "<script>document.title='XSS'</script>",
    image: `<img src="x" onerror="document.title='XSS'">`,
    bold: "Текст <b>жирний</b> тут",
};

/** The three parts as separate Markdown paragraphs. */
export const rawHtmlMarkdown = Object.values(rawHtml).join("\n\n");

/** A direct video link. Its host doesn't exist: tests stub it. */
export const lessonVideoUrl = "https://video.example.test/lesson.mp4";

export const homework = "Здайте";

export const yesNoQuiz = {
    ...quizExercise,
    options: ["Так", "Ні"],
    answer: 0,
};
