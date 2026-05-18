import { useCallback, useEffect } from "react";
import { preload, setAudioModeAsync, useAudioPlayer } from "expo-audio";

const SOUND_SOURCES = {
  correct: require("../../assets/sounds/correct.wav"),
  finish: require("../../assets/sounds/finish.wav"),
  incorrect: require("../../assets/sounds/incorrect.wav"),
  start: require("../../assets/sounds/start.wav"),
  timeout: require("../../assets/sounds/timeout.wav")
};

const VOLUMES = {
  correct: 0.52,
  finish: 0.46,
  incorrect: 0.42,
  start: 0.42,
  timeout: 0.44
};

const SOUND_NAMES = Object.keys(SOUND_SOURCES);

export default function useGameAudio(enabled) {
  const correctPlayer = useAudioPlayer(SOUND_SOURCES.correct, {
    keepAudioSessionActive: true
  });
  const finishPlayer = useAudioPlayer(SOUND_SOURCES.finish, {
    keepAudioSessionActive: true
  });
  const incorrectPlayer = useAudioPlayer(SOUND_SOURCES.incorrect, {
    keepAudioSessionActive: true
  });
  const startPlayer = useAudioPlayer(SOUND_SOURCES.start, {
    keepAudioSessionActive: true
  });
  const timeoutPlayer = useAudioPlayer(SOUND_SOURCES.timeout, {
    keepAudioSessionActive: true
  });

  useEffect(() => {
    setAudioModeAsync({
      interruptionMode: "mixWithOthers",
      playsInSilentMode: true,
      shouldPlayInBackground: false
    }).catch(() => {});

    SOUND_NAMES.forEach((name) => {
      try {
        const preloadResult = preload(SOUND_SOURCES[name]);

        if (preloadResult?.catch) {
          preloadResult.catch(() => {});
        }
      } catch {}
    });
  }, []);

  return useCallback(
    async (name) => {
      if (!enabled) {
        return;
      }

      const players = {
        correct: correctPlayer,
        finish: finishPlayer,
        incorrect: incorrectPlayer,
        start: startPlayer,
        timeout: timeoutPlayer
      };
      const player = players[name];

      if (!player) {
        return;
      }

      try {
        player.volume = VOLUMES[name] || 0.45;
        player.pause();

        if (player.duration > 0) {
          await player.seekTo(0);
        } else {
          player.replace(SOUND_SOURCES[name]);
        }

        player.play();
      } catch {
        try {
          player.replace(SOUND_SOURCES[name]);
          player.play();
        } catch {}
      }
    },
    [correctPlayer, enabled, finishPlayer, incorrectPlayer, startPlayer, timeoutPlayer]
  );
}
