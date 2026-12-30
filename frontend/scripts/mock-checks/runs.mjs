const MODES = ["MULTIPLE_CHOICE", "FILL_IN", "MIXED"];

export function checkRuns({ lesson, questions, sessions, attempts }, err) {
  if (!Array.isArray(sessions)) err("file", "missing sessions array");
  for (const s of sessions ?? []) {
    checkRun(s, lesson, attempts, err);
    checkRunQuestions(s, lesson, questions, err);
    checkRunAnswers(s, attempts, err);
  }
  for (const a of attempts) checkAnswer(a, sessions ?? [], questions, err);
}

function checkRun(s, lesson, attempts, err) {
  if (s.lessonId !== lesson.id) err(s.id, `lessonId ${s.lessonId} is not this lesson (${lesson.id})`);
  if (!MODES.includes(s.mode)) err(s.id, `invalid mode: ${s.mode}`);
  if (!Number.isInteger(s.questionCount) || s.questionCount < 1) err(s.id, "questionCount must be a positive integer");
  const answered = new Set(attempts.filter((a) => a.sessionId === s.id).map((a) => a.questionId)).size;
  if (answered > s.questionCount) err(s.id, `${answered} questions answered but questionCount is ${s.questionCount}`);
}

function checkRunQuestions(s, lesson, questions, err) {
  if (!Array.isArray(s.questionIds) || s.questionIds.length !== s.questionCount)
    err(s.id, "questionIds must list the run's questionCount questions, in order");
  for (const id of s.questionIds ?? []) {
    const q = questions.find((x) => x.id === id);
    if (!q) err(s.id, `questionIds: unknown question ${id}`);
    else if (q.stale && new Date(lesson.vocab.find((v) => v.id === q.vocabId)?.updatedAt) < new Date(s.startedAt))
      err(s.id, `questionIds: ${id} was already stale when the run started`);
  }
}

function checkRunAnswers(s, attempts, err) {
  const own = attempts.filter((a) => a.sessionId === s.id);
  const outside = own.find((a) => !(s.questionIds ?? []).includes(a.questionId));
  if (outside) err(outside.id, "answers a question that is not in its run");
  const early = own.find((a) => new Date(a.answeredAt) < new Date(s.startedAt));
  if (early) err(early.id, "answered before its session started");
}

function checkAnswer(a, sessions, questions, err) {
  if (!sessions.some((s) => s.id === a.sessionId)) err(a.id, `unknown sessionId ${a.sessionId}`);
  const q = questions.find((x) => x.id === a.questionId);
  if (!q) {
    err(a.id, "unknown questionId");
    return;
  }
  if (a.vocabId !== q.vocabId) err(a.id, `vocabId ${a.vocabId} but its question is about ${q.vocabId}`);
  if (a.questionType !== q.type) err(a.id, `questionType ${a.questionType} but its question is ${q.type}`);
  const ok = [q.answer, ...(q.acceptedAnswers ?? [])].some(
    (x) => x.toLowerCase() === a.userAnswer.trim().toLowerCase(),
  );
  if (ok !== a.correct) err(a.id, `correct=${a.correct} but re-marking gives ${ok}`);
}
