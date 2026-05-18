import { DIFFICULTIES, MODES } from "./config";

const SCORE = {
  quickCorrect: 100,
  correct: 70,
  incorrect: -30,
  timeout: -50
};

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(items) {
  return items[randomInt(0, items.length - 1)];
}

function shuffle(items) {
  const next = [...items];

  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(0, index);
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
  }

  return next;
}

function buildOperation(difficultyKey) {
  const config = DIFFICULTIES[difficultyKey];
  const operator = pick(config.operators);
  let left = randomInt(config.min, config.max);
  let right = randomInt(config.min, config.max);
  let answer = 0;

  if (operator === "+") {
    answer = left + right;
  }

  if (operator === "-") {
    if (right > left) {
      [left, right] = [right, left];
    }

    answer = left - right;
  }

  if (operator === "x") {
    left = randomInt(2, config.multiplierMax || 10);
    right = randomInt(2, config.multiplierMax || 10);
    answer = left * right;
  }

  if (operator === "/") {
    right = randomInt(2, config.divisorMax || 10);
    answer = randomInt(2, config.quotientMax || 12);
    left = right * answer;
  }

  return {
    expression: `${left} ${operator} ${right}`,
    answer,
    operator
  };
}

function createWrongAnswer(answer, difficultyKey) {
  const spread = difficultyKey === "hard" ? 18 : difficultyKey === "medium" ? 12 : 7;
  let wrong = answer;

  while (wrong === answer) {
    const direction = Math.random() > 0.5 ? 1 : -1;
    wrong = answer + direction * randomInt(1, spread);
  }

  return wrong;
}

function createChoices(answer, difficultyKey) {
  const choices = new Set([answer]);

  while (choices.size < 4) {
    choices.add(createWrongAnswer(answer, difficultyKey));
  }

  return shuffle([...choices]);
}

export function buildQuestion({ difficultyKey, modeKey, index, dynamicDifficulty }) {
  const config = DIFFICULTIES[difficultyKey];
  const operation = buildOperation(difficultyKey);
  const timeLimit = dynamicDifficulty
    ? Math.max(config.minTimeLimit, Number((config.timeLimit - index * config.dynamicStep).toFixed(1)))
    : config.timeLimit;
  const id = `${Date.now()}-${index}-${Math.random().toString(16).slice(2)}`;

  if (modeKey === "trueFalse") {
    const expectedAnswer = Math.random() > 0.5;
    const displayedAnswer = expectedAnswer
      ? operation.answer
      : createWrongAnswer(operation.answer, difficultyKey);

    return {
      id,
      modeKey,
      difficultyKey,
      expression: `${operation.expression} = ${displayedAnswer}`,
      operation: operation.expression,
      answer: operation.answer,
      displayedAnswer,
      expectedAnswer,
      choices: [],
      timeLimit
    };
  }

  if (modeKey === "multipleChoice") {
    return {
      id,
      modeKey,
      difficultyKey,
      expression: operation.expression,
      operation: operation.expression,
      answer: operation.answer,
      displayedAnswer: null,
      expectedAnswer: operation.answer,
      choices: createChoices(operation.answer, difficultyKey),
      timeLimit
    };
  }

  return {
    id,
    modeKey,
    difficultyKey,
    expression: operation.expression,
    operation: operation.expression,
    answer: operation.answer,
    displayedAnswer: null,
    expectedAnswer: operation.answer,
    choices: [],
    timeLimit
  };
}

export function gradeResponse(question, response, elapsedMs, timedOut = false) {
  const cappedReactionMs = Math.min(elapsedMs, question.timeLimit * 1000);

  if (timedOut) {
    return {
      outcome: "timeout",
      correct: false,
      scoreDelta: SCORE.timeout,
      reactionMs: cappedReactionMs,
      response: null
    };
  }

  let correct = false;
  let normalizedResponse = response;

  if (question.modeKey === "classic") {
    const raw = String(response).replace(",", ".").trim();
    const numeric = Number(raw);
    normalizedResponse = Number.isFinite(numeric) ? numeric : raw;
    correct = Number.isFinite(numeric) && numeric === question.answer;
  }

  if (question.modeKey === "trueFalse") {
    normalizedResponse = Boolean(response);
    correct = normalizedResponse === question.expectedAnswer;
  }

  if (question.modeKey === "multipleChoice" || question.modeKey === "timeAttack") {
    const raw = String(response).replace(",", ".").trim();
    const numeric = Number(raw);
    normalizedResponse = Number.isFinite(numeric) ? numeric : response;
    correct = Number.isFinite(numeric) && numeric === question.answer;
  }

  const isQuick = cappedReactionMs < question.timeLimit * 1000 * 0.75;

  return {
    outcome: correct ? "correct" : "incorrect",
    correct,
    scoreDelta: correct ? (isQuick ? SCORE.quickCorrect : SCORE.correct) : SCORE.incorrect,
    reactionMs: cappedReactionMs,
    response: normalizedResponse
  };
}

export function buildAnswerRecord(question, result) {
  return {
    id: question.id,
    modeKey: question.modeKey,
    difficultyKey: question.difficultyKey,
    expression: question.expression,
    answer: question.answer,
    expectedAnswer: question.expectedAnswer,
    displayedAnswer: question.displayedAnswer,
    response: result.response,
    outcome: result.outcome,
    correct: result.correct,
    scoreDelta: result.scoreDelta,
    reactionMs: result.reactionMs,
    timeLimit: question.timeLimit
  };
}

export function computeStats(answers, score) {
  const total = answers.length;
  const correct = answers.filter((answer) => answer.outcome === "correct").length;
  const incorrect = answers.filter((answer) => answer.outcome === "incorrect").length;
  const unanswered = answers.filter((answer) => answer.outcome === "timeout").length;
  const answered = answers.filter((answer) => answer.outcome !== "timeout");
  const reactionTotal = answered.reduce((sum, answer) => sum + answer.reactionMs, 0);
  const averageReactionMs = answered.length > 0 ? Math.round(reactionTotal / answered.length) : 0;
  const fastestReactionMs = answered.length > 0
    ? Math.min(...answered.map((answer) => answer.reactionMs))
    : 0;
  let bestStreak = 0;
  let activeStreak = 0;

  answers.forEach((answer) => {
    if (answer.correct) {
      activeStreak += 1;
      bestStreak = Math.max(bestStreak, activeStreak);
      return;
    }

    activeStreak = 0;
  });

  return {
    total,
    correct,
    incorrect,
    unanswered,
    accuracy: total > 0 ? Math.round((correct / total) * 100) : 0,
    averageReactionMs,
    fastestReactionMs,
    bestStreak,
    score
  };
}

export function createRoundSummary({
  answers,
  difficultyKey,
  dynamicDifficulty,
  modeKey,
  plannedQuestions,
  score,
  startedAt,
  finishedReason
}) {
  const stats = computeStats(answers, score);
  const finishedAt = new Date().toISOString();

  return {
    id: `${finishedAt}-${Math.random().toString(16).slice(2)}`,
    startedAt,
    finishedAt,
    modeKey,
    modeLabel: MODES[modeKey].label,
    difficultyKey,
    difficultyLabel: DIFFICULTIES[difficultyKey].label,
    dynamicDifficulty,
    plannedQuestions,
    finishedReason,
    score,
    stats,
    answers
  };
}

export function formatSeconds(ms) {
  return `${Math.ceil(ms / 1000)}s`;
}
