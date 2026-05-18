export const DIFFICULTIES = {
  easy: {
    key: "easy",
    label: "Facil",
    description: "Sumas y restas cortas",
    operators: ["+", "-"],
    min: 1,
    max: 20,
    timeLimit: 15,
    minTimeLimit: 8,
    dynamicStep: 0.45,
    totalTime: 75
  },
  medium: {
    key: "medium",
    label: "Medio",
    description: "Suma, resta y multiplicacion",
    operators: ["+", "-", "x"],
    min: 2,
    max: 60,
    multiplierMax: 12,
    timeLimit: 10,
    minTimeLimit: 5,
    dynamicStep: 0.35,
    totalTime: 60
  },
  hard: {
    key: "hard",
    label: "Dificil",
    description: "Incluye division exacta",
    operators: ["+", "-", "x", "/"],
    min: 5,
    max: 120,
    multiplierMax: 15,
    divisorMax: 12,
    quotientMax: 14,
    timeLimit: 7,
    minTimeLimit: 3,
    dynamicStep: 0.25,
    totalTime: 45
  }
};

export const MODES = {
  classic: {
    key: "classic",
    label: "Clasico",
    description: "Ingresar resultado"
  },
  trueFalse: {
    key: "trueFalse",
    label: "Verdadero/Falso",
    description: "Validar igualdad"
  },
  multipleChoice: {
    key: "multipleChoice",
    label: "Multiple choice",
    description: "Elegir entre 4 opciones"
  },
  timeAttack: {
    key: "timeAttack",
    label: "Contra reloj",
    description: "Continuo hasta fallar"
  }
};

export const DEFAULT_ROUND_SIZE = 10;
export const MIN_ROUND_SIZE = 5;
export const MAX_ROUND_SIZE = 30;
