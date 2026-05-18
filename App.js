import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View
} from "react-native";
import { useFonts } from "expo-font";
import {
  Montserrat_400Regular,
  Montserrat_500Medium,
  Montserrat_600SemiBold,
  Montserrat_700Bold
} from "@expo-google-fonts/montserrat";
import {
  PlayfairDisplay_600SemiBold,
  PlayfairDisplay_700Bold
} from "@expo-google-fonts/playfair-display";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";

import MetricCard from "./src/components/MetricCard";
import SegmentedControl from "./src/components/SegmentedControl";
import TimerBar from "./src/components/TimerBar";
import {
  DEFAULT_ROUND_SIZE,
  DIFFICULTIES,
  MAX_ROUND_SIZE,
  MIN_ROUND_SIZE,
  MODES
} from "./src/game/config";
import {
  buildAnswerRecord,
  buildQuestion,
  createRoundSummary,
  gradeResponse
} from "./src/game/engine";
import {
  clearStoredResults,
  loadBestScores,
  loadHistory,
  saveRound
} from "./src/storage/resultsStorage";
import useGameAudio from "./src/hooks/useGameAudio";
import { fonts, palette, spacing } from "./src/theme";

function formatMs(ms) {
  if (!ms) {
    return "-";
  }

  return `${(ms / 1000).toFixed(1)}s`;
}

function formatDate(value) {
  if (!value) {
    return "";
  }

  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

function PrimaryButton({ children, onPress, disabled = false, variant = "primary" }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === "secondary" && styles.buttonSecondary,
        variant === "danger" && styles.buttonDanger,
        disabled && styles.buttonDisabled,
        pressed && !disabled && styles.buttonPressed
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          variant === "secondary" && styles.buttonTextSecondary,
          disabled && styles.buttonTextDisabled
        ]}
      >
        {children}
      </Text>
    </Pressable>
  );
}

function Stepper({ value, onChange, min, max }) {
  return (
    <View style={styles.stepper}>
      <Pressable
        accessibilityRole="button"
        disabled={value <= min}
        onPress={() => onChange(Math.max(min, value - 1))}
        style={({ pressed }) => [
          styles.stepButton,
          value <= min && styles.buttonDisabled,
          pressed && value > min && styles.buttonPressed
        ]}
      >
        <Text style={styles.stepButtonText}>-</Text>
      </Pressable>
      <View style={styles.stepValueWrap}>
        <Text style={styles.stepValue}>{value}</Text>
        <Text style={styles.stepLabel}>iteraciones</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        disabled={value >= max}
        onPress={() => onChange(Math.min(max, value + 1))}
        style={({ pressed }) => [
          styles.stepButton,
          value >= max && styles.buttonDisabled,
          pressed && value < max && styles.buttonPressed
        ]}
      >
        <Text style={styles.stepButtonText}>+</Text>
      </Pressable>
    </View>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Montserrat_400Regular,
    Montserrat_500Medium,
    Montserrat_600SemiBold,
    Montserrat_700Bold,
    PlayfairDisplay_600SemiBold,
    PlayfairDisplay_700Bold
  });
  const [screen, setScreen] = useState("setup");
  const [difficultyKey, setDifficultyKey] = useState("easy");
  const [modeKey, setModeKey] = useState("classic");
  const [roundSize, setRoundSize] = useState(DEFAULT_ROUND_SIZE);
  const [dynamicDifficulty, setDynamicDifficulty] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [history, setHistory] = useState([]);
  const [bestScores, setBestScores] = useState({});
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [input, setInput] = useState("");
  const [answers, setAnswers] = useState([]);
  const [score, setScore] = useState(0);
  const [remainingMs, setRemainingMs] = useState(0);
  const [totalRemainingMs, setTotalRemainingMs] = useState(0);
  const [lastSummary, setLastSummary] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const screenFadeAnim = useRef(new Animated.Value(1)).current;
  const questionEntryAnim = useRef(new Animated.Value(1)).current;
  const questionPulseAnim = useRef(new Animated.Value(1)).current;
  const feedbackAnim = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const scorePulseAnim = useRef(new Animated.Value(1)).current;
  const questionStartedAtRef = useRef(Date.now());
  const roundStartedAtRef = useRef(new Date().toISOString());
  const totalEndsAtRef = useRef(null);
  const currentQuestionRef = useRef(null);
  const currentIndexRef = useRef(0);
  const answersRef = useRef([]);
  const scoreRef = useRef(0);
  const lockedRef = useRef(false);
  const finishedRef = useRef(false);
  const feedbackTimeoutRef = useRef(null);

  const playSound = useGameAudio(soundEnabled);
  const difficultyOptions = useMemo(() => Object.values(DIFFICULTIES), []);
  const modeOptions = useMemo(() => Object.values(MODES), []);
  const selectedDifficulty = DIFFICULTIES[difficultyKey];
  const selectedMode = MODES[modeKey];
  const bestKey = `${modeKey}:${difficultyKey}`;
  const selectedBest = bestScores[bestKey];

  useEffect(() => {
    screenFadeAnim.setValue(0);
    Animated.timing(screenFadeAnim, {
      duration: 240,
      easing: Easing.out(Easing.cubic),
      toValue: 1,
      useNativeDriver: true
    }).start();
  }, [screen, screenFadeAnim]);

  useEffect(() => {
    if (screen !== "playing" || !currentQuestion) {
      return;
    }

    questionEntryAnim.setValue(0);
    questionPulseAnim.setValue(1);
    shakeAnim.setValue(0);

    Animated.timing(questionEntryAnim, {
      duration: 260,
      easing: Easing.out(Easing.cubic),
      toValue: 1,
      useNativeDriver: true
    }).start();
  }, [currentQuestion, questionEntryAnim, questionPulseAnim, screen, shakeAnim]);

  useEffect(() => {
    if (screen !== "playing") {
      return;
    }

    scorePulseAnim.setValue(1);
    Animated.sequence([
      Animated.timing(scorePulseAnim, {
        duration: 90,
        easing: Easing.out(Easing.cubic),
        toValue: 1.07,
        useNativeDriver: true
      }),
      Animated.timing(scorePulseAnim, {
        duration: 150,
        easing: Easing.out(Easing.cubic),
        toValue: 1,
        useNativeDriver: true
      })
    ]).start();
  }, [score, scorePulseAnim, screen]);

  useEffect(() => {
    return () => {
      if (feedbackTimeoutRef.current) {
        clearTimeout(feedbackTimeoutRef.current);
      }
    };
  }, []);

  const showResponseFeedback = useCallback((outcome) => {
    const nextFeedback = outcome === "correct"
      ? { label: "Correcto", tone: "correct" }
      : outcome === "timeout"
        ? { label: "Tiempo", tone: "timeout" }
        : { label: "Error", tone: "wrong" };

    if (feedbackTimeoutRef.current) {
      clearTimeout(feedbackTimeoutRef.current);
    }

    setFeedback(nextFeedback);
    feedbackAnim.setValue(0);

    Animated.parallel([
      Animated.sequence([
        Animated.timing(feedbackAnim, {
          duration: 130,
          easing: Easing.out(Easing.cubic),
          toValue: 1,
          useNativeDriver: true
        }),
        Animated.timing(feedbackAnim, {
          delay: 230,
          duration: 120,
          easing: Easing.in(Easing.cubic),
          toValue: 0,
          useNativeDriver: true
        })
      ]),
      outcome === "correct"
        ? Animated.sequence([
          Animated.timing(questionPulseAnim, {
            duration: 110,
            easing: Easing.out(Easing.cubic),
            toValue: 1.035,
            useNativeDriver: true
          }),
          Animated.timing(questionPulseAnim, {
            duration: 160,
            easing: Easing.out(Easing.cubic),
            toValue: 1,
            useNativeDriver: true
          })
        ])
        : Animated.sequence([
          Animated.timing(shakeAnim, {
            duration: 45,
            toValue: -9,
            useNativeDriver: true
          }),
          Animated.timing(shakeAnim, {
            duration: 60,
            toValue: 9,
            useNativeDriver: true
          }),
          Animated.timing(shakeAnim, {
            duration: 55,
            toValue: -5,
            useNativeDriver: true
          }),
          Animated.timing(shakeAnim, {
            duration: 70,
            toValue: 0,
            useNativeDriver: true
          })
        ])
    ]).start();

    feedbackTimeoutRef.current = setTimeout(() => {
      setFeedback(null);
    }, 540);
  }, [feedbackAnim, questionPulseAnim, shakeAnim]);

  useEffect(() => {
    async function hydrate() {
      const [storedHistory, storedBestScores] = await Promise.all([
        loadHistory(),
        loadBestScores()
      ]);

      setHistory(storedHistory);
      setBestScores(storedBestScores);
    }

    hydrate();
  }, []);

  useEffect(() => {
    currentQuestionRef.current = currentQuestion;
  }, [currentQuestion]);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  const finishRound = useCallback(async (reason, nextAnswers = answersRef.current, nextScore = scoreRef.current) => {
    if (finishedRef.current) {
      return;
    }

    finishedRef.current = true;
    lockedRef.current = true;

    const summary = createRoundSummary({
      answers: nextAnswers,
      difficultyKey,
      dynamicDifficulty,
      modeKey,
      plannedQuestions: modeKey === "timeAttack" ? null : roundSize,
      score: nextScore,
      startedAt: roundStartedAtRef.current,
      finishedReason: reason
    });

    setLastSummary(summary);
    setScreen("results");

    if (reason === "round-complete") {
      playSound("finish");
    }

    if (reason === "total-timeout") {
      playSound("timeout");
    }

    const saved = await saveRound(summary);
    setHistory(saved.history);
    setBestScores(saved.bestScores);
  }, [difficultyKey, dynamicDifficulty, modeKey, playSound, roundSize]);

  const moveToQuestion = useCallback((index) => {
    const nextQuestion = buildQuestion({
      difficultyKey,
      modeKey,
      index,
      dynamicDifficulty
    });

    lockedRef.current = false;
    questionStartedAtRef.current = Date.now();
    currentQuestionRef.current = nextQuestion;
    currentIndexRef.current = index;
    setInput("");
    setCurrentIndex(index);
    setCurrentQuestion(nextQuestion);
    setRemainingMs(nextQuestion.timeLimit * 1000);
  }, [difficultyKey, dynamicDifficulty, modeKey]);

  const startRound = useCallback(() => {
    const startedAt = new Date().toISOString();

    answersRef.current = [];
    scoreRef.current = 0;
    lockedRef.current = false;
    finishedRef.current = false;
    roundStartedAtRef.current = startedAt;
    totalEndsAtRef.current = modeKey === "timeAttack"
      ? Date.now() + DIFFICULTIES[difficultyKey].totalTime * 1000
      : null;

    setAnswers([]);
    setScore(0);
    setLastSummary(null);
    setFeedback(null);
    setTotalRemainingMs(
      modeKey === "timeAttack" ? DIFFICULTIES[difficultyKey].totalTime * 1000 : 0
    );
    setScreen("playing");
    playSound("start");
    moveToQuestion(0);
  }, [difficultyKey, modeKey, moveToQuestion, playSound]);

  const submitResponse = useCallback((response, timedOut = false) => {
    const question = currentQuestionRef.current;

    if (!question || lockedRef.current || finishedRef.current) {
      return;
    }

    if (
      (question.modeKey === "classic" || question.modeKey === "timeAttack")
      && !timedOut
      && String(response).trim() === ""
    ) {
      return;
    }

    lockedRef.current = true;

    const elapsedMs = Date.now() - questionStartedAtRef.current;
    const result = gradeResponse(question, response, elapsedMs, timedOut);
    const record = buildAnswerRecord(question, result);
    const nextAnswers = [...answersRef.current, record];
    const nextScore = scoreRef.current + result.scoreDelta;

    showResponseFeedback(result.outcome);
    playSound(result.outcome);

    answersRef.current = nextAnswers;
    scoreRef.current = nextScore;
    setAnswers(nextAnswers);
    setScore(nextScore);

    const nextIndex = currentIndexRef.current + 1;
    const shouldStopForRound = modeKey !== "timeAttack" && nextIndex >= roundSize;
    const shouldStopForTimeAttack = modeKey === "timeAttack" && (timedOut || !result.correct);

    if (shouldStopForRound) {
      finishRound("round-complete", nextAnswers, nextScore);
      return;
    }

    if (shouldStopForTimeAttack) {
      finishRound(timedOut ? "operation-timeout" : "first-error", nextAnswers, nextScore);
      return;
    }

    setTimeout(() => moveToQuestion(nextIndex), 220);
  }, [finishRound, modeKey, moveToQuestion, playSound, roundSize, showResponseFeedback]);

  useEffect(() => {
    if (screen !== "playing" || !currentQuestion) {
      return undefined;
    }

    const interval = setInterval(() => {
      const activeQuestion = currentQuestionRef.current;

      if (!activeQuestion || finishedRef.current) {
        return;
      }

      const elapsed = Date.now() - questionStartedAtRef.current;
      const nextRemaining = Math.max(0, activeQuestion.timeLimit * 1000 - elapsed);
      setRemainingMs(nextRemaining);

      if (modeKey === "timeAttack" && totalEndsAtRef.current) {
        const totalLeft = Math.max(0, totalEndsAtRef.current - Date.now());
        setTotalRemainingMs(totalLeft);

        if (totalLeft <= 0) {
          finishRound("total-timeout");
          return;
        }
      }

      if (nextRemaining <= 0) {
        submitResponse(null, true);
      }
    }, 160);

    return () => clearInterval(interval);
  }, [currentQuestion, finishRound, modeKey, screen, submitResponse]);

  const clearHistory = useCallback(async () => {
    await clearStoredResults();
    setHistory([]);
    setBestScores({});
  }, []);

  if (!fontsLoaded) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor={palette.cream} />
        <View style={styles.loading}>
          <Text style={styles.loadingText}>Preparando juego...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const renderSetup = () => (
    <ScrollView contentContainerStyle={styles.scrollContent}>
      <View style={styles.hero}>
        <Text style={styles.kicker}>Juego de calculos mentales</Text>
        <Text style={styles.title}>Calculo Mental</Text>
        <Text style={styles.subtitle}>
          Responde operaciones bajo presion de tiempo y mide precision, velocidad y puntaje.
        </Text>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Dificultad</Text>
          <Text style={styles.sectionMeta}>{selectedDifficulty.timeLimit}s por operacion</Text>
        </View>
        <SegmentedControl
          options={difficultyOptions}
          selectedKey={difficultyKey}
          onChange={setDifficultyKey}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Modo de juego</Text>
        <SegmentedControl
          options={modeOptions}
          selectedKey={modeKey}
          onChange={setModeKey}
        />
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Iteraciones</Text>
            <Text style={styles.helperText}>
              En contra reloj se usa como referencia estadistica.
            </Text>
          </View>
        </View>
        <Stepper
          value={roundSize}
          onChange={setRoundSize}
          min={MIN_ROUND_SIZE}
          max={MAX_ROUND_SIZE}
        />
      </View>

      <View style={[styles.section, styles.inlineSection]}>
        <View style={styles.inlineCopy}>
          <Text style={styles.sectionTitle}>Dificultad dinamica</Text>
          <Text style={styles.helperText}>
            Reduce el tiempo disponible en cada nueva operacion.
          </Text>
        </View>
        <Switch
          accessibilityLabel="Activar dificultad dinamica"
          onValueChange={setDynamicDifficulty}
          thumbColor={dynamicDifficulty ? palette.coral : "#FFFFFF"}
          trackColor={{ false: palette.rose, true: palette.wine }}
          value={dynamicDifficulty}
        />
      </View>

      <View style={[styles.section, styles.inlineSection]}>
        <View style={styles.inlineCopy}>
          <Text style={styles.sectionTitle}>Sonidos</Text>
          <Text style={styles.helperText}>
            Activa efectos al iniciar, responder y terminar.
          </Text>
        </View>
        <Switch
          accessibilityLabel="Activar sonidos"
          onValueChange={setSoundEnabled}
          thumbColor={soundEnabled ? palette.coral : "#FFFFFF"}
          trackColor={{ false: palette.rose, true: palette.wine }}
          value={soundEnabled}
        />
      </View>

      <PrimaryButton onPress={startRound}>Iniciar ronda</PrimaryButton>

      <View style={styles.metricsRow}>
        <MetricCard
          label="Mejor puntaje"
          tone="dark"
          value={selectedBest ? selectedBest.score : "-"}
        />
        <MetricCard
          label="Modo actual"
          value={selectedMode.label}
        />
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Historial local</Text>
          {history.length > 0 ? (
            <Pressable onPress={clearHistory} style={styles.linkButton}>
              <Text style={styles.linkText}>Borrar</Text>
            </Pressable>
          ) : null}
        </View>
        {history.length === 0 ? (
          <Text style={styles.emptyText}>Todavia no hay rondas guardadas.</Text>
        ) : (
          history.slice(0, 5).map((item) => (
            <View key={item.id} style={styles.historyItem}>
              <View>
                <Text style={styles.historyTitle}>
                  {item.modeLabel} - {item.difficultyLabel}
                </Text>
                <Text style={styles.historyMeta}>{formatDate(item.finishedAt)}</Text>
              </View>
              <View style={styles.historyScoreWrap}>
                <Text style={styles.historyScore}>{item.score}</Text>
                <Text style={styles.historyMeta}>{item.stats.accuracy}%</Text>
              </View>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );

  const renderAnswerControls = () => {
    if (!currentQuestion) {
      return null;
    }

    if (modeKey === "trueFalse") {
      return (
        <View style={styles.answerGrid}>
          <PrimaryButton onPress={() => submitResponse(true)}>Verdadero</PrimaryButton>
          <PrimaryButton onPress={() => submitResponse(false)} variant="secondary">
            Falso
          </PrimaryButton>
        </View>
      );
    }

    if (modeKey === "multipleChoice") {
      return (
        <View style={styles.choiceGrid}>
          {currentQuestion.choices.map((choice) => (
            <Pressable
              accessibilityRole="button"
              key={choice}
              onPress={() => submitResponse(choice)}
              style={({ pressed }) => [
                styles.choiceButton,
                pressed && styles.buttonPressed
              ]}
            >
              <Text style={styles.choiceText}>{choice}</Text>
            </Pressable>
          ))}
        </View>
      );
    }

    return (
      <View style={styles.inputRow}>
        <TextInput
          autoFocus
          keyboardType={Platform.select({ ios: "numbers-and-punctuation", default: "numeric" })}
          onChangeText={setInput}
          onSubmitEditing={() => submitResponse(input)}
          placeholder="Resultado"
          placeholderTextColor={palette.wine}
          returnKeyType="done"
          style={styles.input}
          value={input}
        />
        <PrimaryButton onPress={() => submitResponse(input)}>Responder</PrimaryButton>
      </View>
    );
  };

  const renderPlaying = () => (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.playingWrap}
    >
      <View style={styles.playingHeader}>
        <View>
          <Text style={styles.kicker}>{selectedMode.label} - {selectedDifficulty.label}</Text>
          <Text style={styles.playingTitle}>
            {modeKey === "timeAttack" ? `Operacion ${currentIndex + 1}` : `${currentIndex + 1}/${roundSize}`}
          </Text>
        </View>
        <Animated.View style={[styles.scoreBadge, { transform: [{ scale: scorePulseAnim }] }]}>
          <Text style={styles.scoreBadgeLabel}>Puntos</Text>
          <Text style={styles.scoreBadgeValue}>{score}</Text>
        </Animated.View>
      </View>

      <View style={styles.timers}>
        <TimerBar
          label="Tiempo operacion"
          remainingMs={remainingMs}
          totalMs={(currentQuestion?.timeLimit || selectedDifficulty.timeLimit) * 1000}
        />
        {modeKey === "timeAttack" ? (
          <TimerBar
            label="Tiempo total"
            remainingMs={totalRemainingMs}
            totalMs={selectedDifficulty.totalTime * 1000}
          />
        ) : null}
      </View>

      <Animated.View
        style={[
          styles.questionPanel,
          feedback?.tone === "correct" && styles.questionPanelCorrect,
          feedback?.tone === "wrong" && styles.questionPanelWrong,
          feedback?.tone === "timeout" && styles.questionPanelTimeout,
          {
            opacity: questionEntryAnim,
            transform: [
              {
                translateY: questionEntryAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [14, 0]
                })
              },
              { translateX: shakeAnim },
              { scale: questionPulseAnim }
            ]
          }
        ]}
      >
        <Text style={styles.questionLabel}>Resolver</Text>
        <Text adjustsFontSizeToFit numberOfLines={2} style={styles.questionText}>
          {currentQuestion?.expression}
        </Text>
        {feedback ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.feedbackBadge,
              feedback.tone === "correct" && styles.feedbackBadgeCorrect,
              feedback.tone === "wrong" && styles.feedbackBadgeWrong,
              feedback.tone === "timeout" && styles.feedbackBadgeTimeout,
              {
                opacity: feedbackAnim,
                transform: [
                  {
                    scale: feedbackAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.92, 1]
                    })
                  }
                ]
              }
            ]}
          >
            <Text style={styles.feedbackText}>{feedback.label}</Text>
          </Animated.View>
        ) : null}
      </Animated.View>

      {renderAnswerControls()}

      <View style={styles.metricsRow}>
        <MetricCard label="Correctas" value={answers.filter((item) => item.correct).length} />
        <MetricCard label="Errores" value={answers.filter((item) => item.outcome === "incorrect").length} />
        <MetricCard label="Sin resp." value={answers.filter((item) => item.outcome === "timeout").length} />
      </View>

      <PrimaryButton onPress={startRound} variant="secondary">
        Reiniciar juego
      </PrimaryButton>
    </KeyboardAvoidingView>
  );

  const renderResults = () => {
    const summary = lastSummary;

    if (!summary) {
      return null;
    }

    return (
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.hero}>
          <Text style={styles.kicker}>Ronda finalizada</Text>
          <Text style={styles.title}>{summary.score} puntos</Text>
          <Text style={styles.subtitle}>
            {summary.modeLabel} - {summary.difficultyLabel} - {summary.stats.total} operaciones
          </Text>
        </View>

        <View style={styles.metricsRow}>
          <MetricCard label="Precision" value={`${summary.stats.accuracy}%`} tone="dark" />
          <MetricCard label="Promedio" value={formatMs(summary.stats.averageReactionMs)} />
          <MetricCard label="Racha" value={summary.stats.bestStreak} />
        </View>

        <View style={styles.metricsRow}>
          <MetricCard label="Correctas" value={summary.stats.correct} />
          <MetricCard label="Incorrectas" value={summary.stats.incorrect} />
          <MetricCard label="Sin respuesta" value={summary.stats.unanswered} />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Detalle de respuestas</Text>
          {summary.answers.map((answer, index) => (
            <View key={answer.id} style={styles.answerItem}>
              <View style={styles.answerNumber}>
                <Text style={styles.answerNumberText}>{index + 1}</Text>
              </View>
              <View style={styles.answerCopy}>
                <Text style={styles.answerExpression}>{answer.expression}</Text>
                <Text style={styles.historyMeta}>
                  Tu respuesta: {answer.response === null ? "sin respuesta" : String(answer.response)}
                </Text>
              </View>
              <Text
                style={[
                  styles.answerDelta,
                  answer.scoreDelta < 0 && styles.answerDeltaNegative
                ]}
              >
                {answer.scoreDelta > 0 ? `+${answer.scoreDelta}` : answer.scoreDelta}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.resultActions}>
          <PrimaryButton onPress={startRound}>Jugar otra vez</PrimaryButton>
          <PrimaryButton onPress={() => setScreen("setup")} variant="secondary">
            Configurar
          </PrimaryButton>
        </View>
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ExpoStatusBar style="dark" backgroundColor={palette.cream} />
      <StatusBar barStyle="dark-content" backgroundColor={palette.cream} />
      <Animated.View style={[styles.screenAnimated, { opacity: screenFadeAnim }]}>
        {screen === "setup" ? renderSetup() : null}
        {screen === "playing" ? renderPlaying() : null}
        {screen === "results" ? renderResults() : null}
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: palette.cream,
    flex: 1
  },
  screenAnimated: {
    flex: 1
  },
  loading: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    padding: spacing.lg
  },
  loadingText: {
    color: palette.ink,
    fontFamily: fonts.bodySemi,
    fontSize: 16
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl
  },
  hero: {
    paddingBottom: spacing.md,
    paddingTop: spacing.sm
  },
  kicker: {
    color: palette.coral,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    letterSpacing: 0,
    marginBottom: 7,
    textTransform: "uppercase"
  },
  title: {
    color: palette.ink,
    fontFamily: fonts.display,
    fontSize: 40,
    lineHeight: 46
  },
  subtitle: {
    color: palette.wine,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 10
  },
  section: {
    marginTop: spacing.lg
  },
  inlineSection: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: palette.rose,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    padding: spacing.md
  },
  inlineCopy: {
    flex: 1,
    paddingRight: spacing.md
  },
  sectionHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: spacing.sm
  },
  sectionTitle: {
    color: palette.ink,
    fontFamily: fonts.displaySemi,
    fontSize: 21,
    lineHeight: 27
  },
  sectionMeta: {
    color: palette.wine,
    fontFamily: fonts.bodySemi,
    fontSize: 12
  },
  helperText: {
    color: palette.wine,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4
  },
  stepper: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: palette.rose,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    padding: spacing.sm
  },
  stepButton: {
    alignItems: "center",
    backgroundColor: palette.ink,
    borderRadius: 8,
    height: 48,
    justifyContent: "center",
    width: 54
  },
  stepButtonText: {
    color: palette.cream,
    fontFamily: fonts.bodyBold,
    fontSize: 22,
    lineHeight: 25
  },
  stepValueWrap: {
    alignItems: "center"
  },
  stepValue: {
    color: palette.ink,
    fontFamily: fonts.display,
    fontSize: 30,
    lineHeight: 34
  },
  stepLabel: {
    color: palette.wine,
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    textTransform: "uppercase"
  },
  button: {
    alignItems: "center",
    backgroundColor: palette.coral,
    borderColor: palette.coral,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    marginTop: spacing.md,
    minHeight: 52,
    paddingHorizontal: spacing.md,
    paddingVertical: 14
  },
  buttonSecondary: {
    backgroundColor: "#FFFFFF",
    borderColor: palette.wine
  },
  buttonDanger: {
    backgroundColor: palette.ink,
    borderColor: palette.ink
  },
  buttonDisabled: {
    opacity: 0.42
  },
  buttonPressed: {
    opacity: 0.8
  },
  buttonText: {
    color: "#FFFFFF",
    fontFamily: fonts.bodyBold,
    fontSize: 15
  },
  buttonTextSecondary: {
    color: palette.wine
  },
  buttonTextDisabled: {
    color: palette.rose
  },
  metricsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.lg
  },
  linkButton: {
    paddingHorizontal: 8,
    paddingVertical: 6
  },
  linkText: {
    color: palette.coral,
    fontFamily: fonts.bodyBold,
    fontSize: 13
  },
  emptyText: {
    color: palette.wine,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 20
  },
  historyItem: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: palette.rose,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
    padding: spacing.md
  },
  historyTitle: {
    color: palette.ink,
    fontFamily: fonts.bodyBold,
    fontSize: 14
  },
  historyMeta: {
    color: palette.wine,
    fontFamily: fonts.body,
    fontSize: 12,
    marginTop: 4
  },
  historyScoreWrap: {
    alignItems: "flex-end"
  },
  historyScore: {
    color: palette.coral,
    fontFamily: fonts.display,
    fontSize: 24,
    lineHeight: 28
  },
  playingWrap: {
    flex: 1,
    padding: spacing.md
  },
  playingHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.sm
  },
  playingTitle: {
    color: palette.ink,
    fontFamily: fonts.display,
    fontSize: 32,
    lineHeight: 38
  },
  scoreBadge: {
    alignItems: "flex-end",
    backgroundColor: palette.ink,
    borderRadius: 8,
    minWidth: 96,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  scoreBadgeLabel: {
    color: palette.rose,
    fontFamily: fonts.bodySemi,
    fontSize: 11,
    textTransform: "uppercase"
  },
  scoreBadgeValue: {
    color: palette.cream,
    fontFamily: fonts.display,
    fontSize: 26,
    lineHeight: 30
  },
  timers: {
    gap: spacing.md,
    marginTop: spacing.lg
  },
  questionPanel: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: palette.rose,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    marginTop: spacing.lg,
    minHeight: 180,
    padding: spacing.lg
  },
  questionPanelCorrect: {
    borderColor: palette.coral
  },
  questionPanelWrong: {
    borderColor: palette.wine
  },
  questionPanelTimeout: {
    borderColor: palette.ink
  },
  questionLabel: {
    color: palette.coral,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    marginBottom: spacing.sm,
    textTransform: "uppercase"
  },
  questionText: {
    color: palette.ink,
    fontFamily: fonts.display,
    fontSize: 52,
    lineHeight: 60,
    textAlign: "center"
  },
  feedbackBadge: {
    alignItems: "center",
    borderRadius: 8,
    bottom: spacing.md,
    justifyContent: "center",
    minHeight: 34,
    minWidth: 92,
    paddingHorizontal: 12,
    position: "absolute"
  },
  feedbackBadgeCorrect: {
    backgroundColor: palette.coral
  },
  feedbackBadgeWrong: {
    backgroundColor: palette.wine
  },
  feedbackBadgeTimeout: {
    backgroundColor: palette.ink
  },
  feedbackText: {
    color: "#FFFFFF",
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    textTransform: "uppercase"
  },
  inputRow: {
    gap: spacing.sm,
    marginTop: spacing.lg
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderColor: palette.wine,
    borderRadius: 8,
    borderWidth: 1,
    color: palette.ink,
    fontFamily: fonts.bodyBold,
    fontSize: 24,
    minHeight: 56,
    paddingHorizontal: spacing.md
  },
  answerGrid: {
    gap: spacing.sm,
    marginTop: spacing.lg
  },
  choiceGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.lg
  },
  choiceButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: palette.wine,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 72,
    width: "48%"
  },
  choiceText: {
    color: palette.ink,
    fontFamily: fonts.display,
    fontSize: 28,
    lineHeight: 34
  },
  resultActions: {
    gap: spacing.sm,
    marginTop: spacing.md
  },
  answerItem: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: palette.rose,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    marginTop: spacing.sm,
    padding: spacing.md
  },
  answerNumber: {
    alignItems: "center",
    backgroundColor: palette.cream,
    borderRadius: 8,
    height: 34,
    justifyContent: "center",
    marginRight: spacing.sm,
    width: 34
  },
  answerNumberText: {
    color: palette.wine,
    fontFamily: fonts.bodyBold,
    fontSize: 13
  },
  answerCopy: {
    flex: 1
  },
  answerExpression: {
    color: palette.ink,
    fontFamily: fonts.bodyBold,
    fontSize: 14
  },
  answerDelta: {
    color: palette.coral,
    fontFamily: fonts.bodyBold,
    fontSize: 15
  },
  answerDeltaNegative: {
    color: palette.wine
  }
});
