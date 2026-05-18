import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { fonts, palette } from "../theme";

export default function SegmentedControl({ options, selectedKey, onChange }) {
  return (
    <View style={styles.wrap}>
      {options.map((option) => {
        const selected = option.key === selectedKey;

        return (
          <Pressable
            key={option.key}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.key)}
            style={({ pressed }) => [
              styles.option,
              selected && styles.optionSelected,
              pressed && styles.optionPressed
            ]}
          >
            <Text style={[styles.label, selected && styles.labelSelected]}>
              {option.label}
            </Text>
            {option.description ? (
              <Text style={[styles.description, selected && styles.descriptionSelected]}>
                {option.description}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -5,
    rowGap: 10
  },
  option: {
    backgroundColor: "#FFFFFF",
    borderColor: palette.rose,
    borderRadius: 8,
    borderWidth: 1,
    marginHorizontal: 5,
    minHeight: 68,
    paddingHorizontal: 12,
    paddingVertical: 10,
    width: "46%"
  },
  optionSelected: {
    backgroundColor: palette.wine,
    borderColor: palette.wine
  },
  optionPressed: {
    opacity: 0.82
  },
  label: {
    color: palette.ink,
    fontFamily: fonts.bodyBold,
    fontSize: 14
  },
  labelSelected: {
    color: palette.cream
  },
  description: {
    color: palette.wine,
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 15,
    marginTop: 4
  },
  descriptionSelected: {
    color: palette.rose
  }
});
