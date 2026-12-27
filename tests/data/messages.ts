/** The app's Ukrainian messages. Add one when a spec needs it. */
export const messages = {
    // Every form
    networkError: "Помилка мережі",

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
    accountNotFound: "Користувача не знайдено",
    ownAccountDeletion: "Ви не можете видалити власний обліковий запис",

    // Access
    signInRequired: "Увійдіть до облікового запису",
    adminRightsRequired: "Потрібні права адміністратора",

    invalidOrigin: "Неприпустиме джерело запиту",
    enrolFirst: "Спочатку запишіться на курс",
    jsonRequired: "Потрібен application/json",

    // API contract
    invalidJson: "Некоректний JSON",
    routeNotFound: "Маршрут не знайдено",
    invalidAddress: "Некоректна адреса",
    doneRequired: "Обов’язкове поле: done",
    doneNotBoolean: "Потрібне значення true або false: done",
    idsNotList: "Потрібен масив: ids",
    firstIdNotText: "Потрібен текст: ids.0",

    // Exercises
    chooseAnswer: "Оберіть відповідь",
    wrongAnswer: "Відповідь неправильна. Спробуйте ще раз.",
    invalidRunResult: "Некоректний результат виконання",
    runTimeLimit: "Час виконання перевищено (5 секунд)",
    declareSolve: "Оголосіть функцію solve",

    // Enrolment
    enrolledInCourse: "Ви записані на курс.",

    // Participants
    userNotFound: "Користувача з таким email не знайдено",

    // Catalog
    noCoursesFound: "Курсів не знайдено. Спробуйте інший запит.",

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

    // Chapter and exercise management
    notesTooLong: "Не більше 60000 символів: notes",
    homeworkTooLong: "Не більше 10000 символів: homework",
    promptTooLong: "Не більше 10000 символів: prompt",
    starterTooLong: "Не більше 20000 символів: starter",
    linkRequired: "Потрібне HTTP або HTTPS посилання",
    quizOptionsRule: "Додайте 2–8 варіантів і правильний номер відповіді",
    invalidOptionsJson: "Некоректний JSON: options",
    invalidTestsJson: "Некоректний JSON: tests",
    videoUrlTooLong: "Не більше 2000 символів: video_url",
    notesNotText: "Потрібен текст: notes",
    videoUrlNotText: "Потрібен текст: video_url",
    homeworkNotText: "Потрібен текст: homework",
    idsRequired: "Обов’язкове поле: ids",
    codeTestsRequired: "Додайте хоча б один тест для solve(...args)",
    tooManyTests: "Не більше 30 елементів: tests",
    tooManyInputs: "Не більше 10 елементів: tests.0.input",
    promptEmpty: "Поле не може бути порожнім: prompt",
    secondOptionEmpty: "Поле не може бути порожнім: options.1",
    secondOptionTooLong: "Не більше 1000 символів: options.1",
    answerTooSmall: "Число має бути не менше 0: answer",
    answerTooBig: "Число має бути не більше 7: answer",
    answerNotWhole: "Потрібне ціле число: answer",
    answerNotNumber: "Потрібне число: answer",
    kindRequired: "Обов’язкове поле: kind",
    unknownKind: "Потрібне одне зі значень QUIZ, CODE: kind",
    optionsNotList: "Потрібен масив: options",
    testsNotList: "Потрібен масив: tests",
    testInputRequired: "Обов’язкове поле: tests.0.input",
    testExpectedRequired: "Обов’язкове поле: tests.0.expected",
    firstOptionNotText: "Потрібен текст: options.0",
    firstTestNotObject: "Потрібен JSON-об’єкт: tests.0",
    deleteChapterConfirm: "Видалити розділ і його результати?",
    deleteExerciseConfirm: "Видалити вправу та її результати?",
    deleteFileConfirm: (name: string) => `Видалити ${name}?`,
    revokeAccessConfirm: (email: string) => `Відкликати доступ для ${email}?`,

    // Lesson
    notesBeingPrepared: "Конспект ще готується.",

    // Course files
    fileSizeLimit: "Файл має бути від 1 байта до 5 MB",
    fileTypeNotAllowed: "Дозволено PDF, TXT, MD, CSV, JSON, PNG, JPG, ZIP",
    chooseFile: "Оберіть файл",
    requestTooLarge: "Завеликий запит",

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
