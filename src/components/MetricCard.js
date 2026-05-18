import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { fonts, palette } from "../theme";

export default function MetricCard({ label, value, tone = "light" }) {
  const dark = tone === "dark";

  return (
    <View style={[styles.card, dark && styles.cardDark]}>
      <Text style={[styles.value, dark && styles.valueDark]}>{value}</Text>
      <Text style={[styles.label, dark && styles.labelDark]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderColor: palette.rose,
    borderRadius: 8,
    borderWidth: 1,
    flexGrow: 1,
    minWidth: "30%",
    paddingHorizontal: 12,
    paddingVertical: 12
  },
  cardDark: {
    backgroundColor: palette.ink,
    borderColor: palette.ink
  },
  value: {
    color: palette.ink,
    fontFamily: fonts.display,
    fontSize: 22,
    lineHeight: 27
  },
  valueDark: {
    color: palette.cream
  },
  label: {
    color: palette.wine,
    fontFamily: fonts.bodyMedium,
    fontSize: 11,
    lineHeight: 15,
    marginTop: 3,
    textTransform: "uppercase"
  },
  labelDark: {
    color: palette.rose
  }
});
