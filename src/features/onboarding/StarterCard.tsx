import { View } from "react-native";
import { Card } from "@/components/Card";
import { Stepper } from "@/components/Stepper";
import { Text } from "@/components/Text";
import { TextField } from "@/components/TextField";
import { signedPoints, stepMagnitude } from "@/domain/activities";
import type { Polarity } from "@/domain/activities";
import { LIMITS } from "@/domain/limits";
import { copy } from "@/lib/copy/en";
import { spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";
import type { StarterDraft } from "./steps";

type Props = {
  number: number;
  draft: StarterDraft;
  polarity: Polarity;
  placeholder: string;
  showError: boolean;
  onChange: (draft: StarterDraft) => void;
};

/** One starter activity: the editor's name, points and message, without the extras. */
export function StarterCard({ number, draft, polarity, placeholder, showError, onChange }: Props) {
  const { colors } = useTheme();
  const text = copy.onboarding.starter;
  const positive = polarity === "positive";
  const missingName = showError && !draft.name.trim();

  return (
    <Card style={{ gap: spacing.lg }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
        <View
          style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: positive ? colors.primaryTint : colors.dangerTint,
          }}
        >
          <Text variant="label" color={positive ? colors.onPrimaryTint : colors.onDangerTint}>
            {text.number(number)}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <TextField
            accessibilityLabel={`${text.name} ${number}`}
            placeholder={placeholder}
            value={draft.name}
            onChangeText={(name) => onChange({ ...draft, name })}
            maxLength={LIMITS.activityNameMax}
            error={missingName ? copy.onboarding.starter.needsNames : undefined}
          />
        </View>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text variant="label" muted>
          {text.points}
        </Text>
        <Stepper
          display={copy.common.points(signedPoints(polarity, draft.magnitude))}
          color={positive ? colors.primary : colors.danger}
          onDecrease={() => onChange({ ...draft, magnitude: stepMagnitude(draft.magnitude, -1) })}
          onIncrease={() => onChange({ ...draft, magnitude: stepMagnitude(draft.magnitude, 1) })}
          decreaseLabel={copy.activities.editor.decrease}
          increaseLabel={copy.activities.editor.increase}
          accessibilityLabel={`${text.points} ${number}`}
        />
      </View>
      <TextField
        label={text.message}
        placeholder={positive ? text.successPlaceholder : text.warningPlaceholder}
        value={draft.message}
        onChangeText={(message) => onChange({ ...draft, message })}
        maxLength={LIMITS.messageMax}
        multiline
      />
    </Card>
  );
}
