import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { fonts, palette } from "../theme";
import { formatSeconds } from "../game/engine";

export default function TimerBar({ label, remainingMs, totalMs }) {
  const progress = totalMs > 0 ? Math.max(0, Math.min(1, remainingMs / totalMs)) : 0;
  const progressAnim = useRef(new Animated.Value(progress)).current;

  useEffect(() => {
    Animated.timing(progressAnim, {
      duration: 140,
      easing: Easing.out(Easing.quad),
      toValue: progress,
      useNativeDriver: false
    }).start();
  }, [progress, progressAnim]);

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.time}>{formatSeconds(remainingMs)}</Text>
      </View>
      <View style={styles.track}>
        <Animated.View
          style={[
            styles.fill,
            {
              width: progressAnim.interpolate({
                inputRange: [0, 1],
                outputRange: ["0%", "100%"]
              })
            }
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 7
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  label: {
    color: palette.wine,
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    textTransform: "uppercase"
  },
  time: {
    color: palette.ink,
    fontFamily: fonts.bodyBold,
    fontSize: 13
  },
  track: {
    backgroundColor: palette.rose,
    borderRadius: 6,
    height: 10,
    overflow: "hidden"
  },
  fill: {
    backgroundColor: palette.coral,
    borderRadius: 6,
    height: "100%"
  }
});
