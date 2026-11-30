import Feather from "@expo/vector-icons/Feather";
import { Modal, Pressable, ScrollView, TextInput, View } from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { Button } from "@/components/Button";
import { Text } from "@/components/Text";
import type { Activity } from "@/db/repos/activities";
import { iconOrDefault } from "@/features/activities/icons";
import { LIMITS } from "@/domain/limits";
import { copy } from "@/lib/copy/en";
import { fonts, radius, spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";

type Props = {
  activity: Activity | null;
  answers: Record<string, boolean>;
  notes: Record<string, string>;
  onAnswer: (questionId: number, answer: boolean | null) => void;
  onNote: (questionId: number, note: string) => void;
  onSave: () => void;
  onUntick: () => void;
};

/**
 * The popup when you tick an activity (check-in design): its XP, your message, and its follow-up
 * questions, each with yes/no and an optional note. Draining activities show their warning in
 * amber, as in the flow diagram. It moves up out of the keyboard's way while you type a note.
 */
export function ActivityPopup({
  activity,
  answers,
  notes,
  onAnswer,
  onNote,
  onSave,
  onUntick,
}: Props) {
  const { colors } = useTheme();
  const text = copy.checkIn.popup;
  if (!activity) return null;
  const positive = activity.points > 0;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onSave} statusBarTranslucent>
      <KeyboardAvoidingView
        behavior="padding"
        style={{ flex: 1, justifyContent: "center", padding: spacing.lg }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={text.save}
          onPress={onSave}
          style={{ ...fill, backgroundColor: "rgba(0,0,0,0.35)" }}
        />
        <View
          style={{
            maxHeight: "90%",
            borderRadius: radius.lg + 8,
            backgroundColor: colors.surface,
          }}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg, alignItems: "stretch" }}
          >
            <View style={{ alignItems: "center", gap: spacing.md }}>
              <View
                style={{
                  width: 88,
                  height: 88,
                  borderRadius: 44,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: positive ? colors.primaryTint : colors.warningTint,
                }}
              >
                <Feather
                  name={iconOrDefault(activity.icon)}
                  size={34}
                  color={positive ? colors.onPrimaryTint : colors.onWarningTint}
                />
              </View>
              <Text
                variant="display"
                color={positive ? colors.onPrimaryTint : colors.onDangerTint}
                style={{ fontSize: 40, lineHeight: 48 }}
              >
                {text.xp(copy.common.points(activity.points))}
              </Text>
              <Text variant="overline" muted style={{ textAlign: "center" }}>
                {activity.name}
              </Text>
            </View>

            {activity.message ? (
              <View
                style={
                  positive
                    ? undefined
                    : {
                        padding: spacing.lg,
                        borderRadius: radius.md,
                        backgroundColor: colors.warningTint,
                      }
                }
              >
                <Text
                  variant="heading"
                  color={positive ? colors.text : colors.onWarningTint}
                  style={{
                    textAlign: "center",
                    fontFamily: fonts.bold,
                    fontSize: 22,
                    lineHeight: 30,
                  }}
                >
                  {activity.message}
                </Text>
              </View>
            ) : null}

            {activity.questions.length > 0 ? (
              <View
                style={{
                  gap: spacing.lg,
                  borderTopWidth: 2,
                  borderTopColor: colors.background,
                  paddingTop: spacing.lg,
                }}
              >
                <Text variant="overline" muted>
                  {text.quickOnes}
                </Text>
                {activity.questions.map((q) => (
                  <View key={q.id} style={{ gap: spacing.sm }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                      <Text variant="bodyStrong" style={{ flex: 1, fontSize: 18 }}>
                        {q.text}
                      </Text>
                      <View
                        accessibilityRole="radiogroup"
                        style={{ flexDirection: "row", gap: spacing.sm }}
                      >
                        <YesNo
                          label={text.yes}
                          question={q.text}
                          selected={answers[q.id] === true}
                          onPress={() => onAnswer(q.id, answers[q.id] === true ? null : true)}
                        />
                        <YesNo
                          label={text.no}
                          question={q.text}
                          selected={answers[q.id] === false}
                          onPress={() => onAnswer(q.id, answers[q.id] === false ? null : false)}
                        />
                      </View>
                    </View>
                    <TextInput
                      value={notes[q.id] ?? ""}
                      onChangeText={(note) => onNote(q.id, note)}
                      placeholder={text.notePlaceholder}
                      placeholderTextColor={colors.textMuted}
                      accessibilityLabel={text.noteLabel(q.text)}
                      maxLength={LIMITS.answerNoteMax}
                      multiline
                      style={{
                        minHeight: 48,
                        paddingHorizontal: spacing.lg,
                        paddingVertical: spacing.sm,
                        borderRadius: radius.md,
                        backgroundColor: colors.field,
                        color: colors.text,
                        fontFamily: fonts.regular,
                        fontSize: 17,
                        textAlignVertical: "center",
                      }}
                    />
                  </View>
                ))}
              </View>
            ) : null}

            <Button label={text.save} onPress={onSave} />
            <Pressable
              accessibilityRole="button"
              onPress={onUntick}
              style={{ minHeight: 44, alignItems: "center", justifyContent: "center" }}
            >
              <Text variant="bodyStrong" muted>
                {text.untick}
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function YesNo({
  label,
  question,
  selected,
  onPress,
}: {
  label: string;
  question: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`${question} ${label}`}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        minWidth: 72,
        minHeight: 56,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.pill,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 2,
        borderColor: selected ? colors.primary : colors.border,
        backgroundColor: selected ? colors.primary : colors.surface,
      }}
    >
      <Text
        variant="bodyStrong"
        style={{ fontSize: 18 }}
        color={selected ? colors.onPrimary : colors.text}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;
