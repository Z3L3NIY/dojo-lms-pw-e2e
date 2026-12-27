/** The app's Ukrainian messages. Add one when a spec needs it. */
export const messages = {
    // Accounts
    invalidCredentials: "Неправильний email або пароль",
    invalidEmail: "Вкажіть коректний email",
    invalidName: "Вкажіть ім’я",
    shortPassword: "Пароль — щонайменше 8 символів",
    emailTaken: "Цей email уже зареєстровано",
    tooManyAttempts: "Забагато спроб. Повторіть через 15 хвилин",
    nameTooLong: "Не більше 80 символів: name",
    passwordTooLong: "Не більше 128 символів: password",
    nameRequired: "Обов’язкове поле: name",
    passwordRequired: "Обов’язкове поле: password",
    nameNotText: "Потрібен текст: name",
    passwordNotText: "Потрібен текст: password",

    // Access
    signInRequired: "Увійдіть до облікового запису",
    adminRightsRequired: "Потрібні права адміністратора",

    invalidOrigin: "Неприпустиме джерело запиту",
    enrolFirst: "Спочатку запишіться на курс",

    // Exercises
    chooseAnswer: "Оберіть відповідь",
    wrongAnswer: "Відповідь неправильна. Спробуйте ще раз.",
    invalidRunResult: "Некоректний результат виконання",
    runTimeLimit: "Час виконання перевищено (5 секунд)",
    declareSolve: "Оголосіть функцію solve",

    // Enrolment
    enrolledInCourse: "Ви записані на курс.",

    // Course content
    pageNotFound: "Сторінку не знайдено",
    courseNotFound: "Курс не знайдено",
    chapterNotFound: "Розділ не знайдено",
    exerciseNotFound: "Вправу не знайдено",
    fileNotFound: "Файл не знайдено",
    submissionNotFound: "Роботу не знайдено",
    incompleteOrder: "Порядок має містити всі елементи без повторів",

    // Course management
    deleteCourseConfirm: "Видалити курс і всі його дані?",
    titleTooShort: "Назва — щонайменше 2 символи",
    titleTooLong: "Не більше 180 символів: title",
    descriptionTooLong: "Не більше 10000 символів: description",
    categoryTooLong: "Не більше 80 символів: category",
    titleRequired: "Обов’язкове поле: title",
    titleNotText: "Потрібен текст: title",
    descriptionNotText: "Потрібен текст: description",
    categoryNotText: "Потрібен текст: category",
    publishedNotBoolean: "Потрібне значення true або false: published",
    bodyNotObject: "Потрібен JSON-об’єкт",

    // Lesson
    notesBeingPrepared: "Конспект ще готується.",

    // Homework
    answerRequired: "Додайте відповідь або посилання",
    answerTooLong: "Не більше 10000 символів: content",
    answerMissing: "Обов’язкове поле: content",
    answerNotText: "Потрібен текст: content",
    noHomework: "Для цього розділу немає ДЗ",
    homeworkPending: "Робота вже очікує перевірки",
    homeworkAccepted: "Роботу вже зараховано",
    revisionCommentRequired: "Поясніть, що потрібно доопрацювати",
    unknownReviewStatus: "Потрібне одне зі значень ACCEPTED, REVISION: status",
    reviewStatusMissing: "Обов’язкове поле: status",
    feedbackNotText: "Потрібен текст: feedback",
    feedbackTooLong: "Не більше 5000 символів: feedback",
};
