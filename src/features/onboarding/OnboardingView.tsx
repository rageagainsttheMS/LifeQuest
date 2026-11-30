import { useState } from "react";
import { Pressable, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { Button } from "@/components/Button";
import { ProgressRing } from "@/components/ProgressRing";
import { Text } from "@/components/Text";
import { TextField } from "@/components/TextField";
import { TimeField } from "@/components/TimeField";
import type { Polarity } from "@/domain/activities";
import { LIMITS } from "@/domain/limits";
import { ONBOARDING_STEPS } from "@/domain/settings";
import type { OnboardingStep } from "@/domain/settings";
import type { TimeOfDay } from "@/domain/time";
import { copy } from "@/lib/copy/en";
import { radius, spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { StarterCard } from "./StarterCard";
import { STARTERS, emptyStarters, previousStep, startersReady } from "./steps";
import type { StarterDraft } from "./steps";

type Props = {
  step: OnboardingStep;
  name: string;
  checkInTime: TimeOfDay;
  busy: boolean;
  onSaveName: (name: string) => void;
  onSaveTime: (time: TimeOfDay) => void;
  onSaveStarters: (drafts: StarterDraft[], polarity: Polarity) => void;
  onBack: (to: OnboardingStep) => void;
  onFinish: () => void;
};

/**
 * First launch: your name, the check-in time, three Nourishing activities, one Draining, then go.
 * No design exists, so it follows the app's existing style (decisions.md, 29 Nov 2026).
 */
export function OnboardingView(props: Props) {
  const { colors } = useTheme();
  const back = previousStep(props.step);
  const index = ONBOARDING_STEPS.indexOf(props.step);

  return (
    <View style={{ flex: 1 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: spacing.xl,
          paddingTop: spacing.lg,
          minHeight: 56,
        }}
      >
        <View style={{ width: 64 }}>
          {back ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => props.onBack(back)}
              hitSlop={12}
              disabled={props.busy}
            >
              <Text variant="bodyStrong" muted style={{ fontSize: 18 }}>
                {copy.onboarding.back}
              </Text>
            </Pressable>
          ) : null}
        </View>
        <View
          accessible
          accessibilityLabel={copy.onboarding.step(index + 1, ONBOARDING_STEPS.length)}
          style={{ flexDirection: "row", gap: spacing.sm }}
        >
          {ONBOARDING_STEPS.map((s, i) => (
            <View
              key={s}
              style={{
                width: 28,
                height: 8,
                borderRadius: radius.pill,
                backgroundColor: i <= index ? colors.primary : colors.panel,
              }}
            />
          ))}
        </View>
        <View style={{ width: 64 }} />
      </View>

      {/* Keyed by step, so each step starts with fresh local state. */}
      <StepBody key={props.step} {...props} />
    </View>
  );
}

function StepBody(props: Props) {
  switch (props.step) {
    case "name":
      return <NameStep {...props} />;
    case "time":
      return <TimeStep {...props} />;
    case "nourishing":
      return <StartersStep {...props} polarity="positive" />;
    case "draining":
      return <StartersStep {...props} polarity="negative" />;
    case "ready":
      return <ReadyStep {...props} />;
  }
}

function StepLayout({
  title,
  body,
  children,
  footer,
}: {
  title: string;
  body: string;
  children?: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <>
      <KeyboardAwareScrollView
        bottomOffset={spacing.xl}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: spacing.xl, gap: spacing.xl }}
      >
        <View style={{ gap: spacing.md }}>
          <Text variant="display" accessibilityRole="header">
            {title}
          </Text>
          <Text muted style={{ fontSize: 18, lineHeight: 26 }}>
            {body}
          </Text>
        </View>
        {children}
      </KeyboardAwareScrollView>
      <View style={{ padding: spacing.xl, paddingTop: spacing.md }}>{footer}</View>
    </>
  );
}

function NameStep({ name: saved, busy, onSaveName }: Props) {
  const text = copy.onboarding.name;
  const [name, setName] = useState(saved);
  return (
    <StepLayout
      title={text.title}
      body={text.body}
      footer={
        <Button label={copy.onboarding.next} busy={busy} onPress={() => onSaveName(name.trim())} />
      }
    >
      <TextField
        label={text.label}
        placeholder={text.placeholder}
        value={name}
        onChangeText={setName}
        maxLength={LIMITS.nameMax}
        autoCapitalize="words"
        autoComplete="given-name"
        returnKeyType="next"
        onSubmitEditing={() => onSaveName(name.trim())}
      />
    </StepLayout>
  );
}

function TimeStep({ checkInTime, busy, onSaveTime }: Props) {
  const text = copy.onboarding.time;
  const [time, setTime] = useState(checkInTime);
  return (
    <StepLayout
      title={text.title}
      body={text.body}
      footer={<Button label={copy.onboarding.next} busy={busy} onPress={() => onSaveTime(time)} />}
    >
      <View style={{ gap: spacing.sm }}>
        <Text variant="label" muted>
          {text.label}
        </Text>
        <TimeField value={time} onChange={setTime} label={text.label} />
      </View>
      <Text muted>{text.permissionNote}</Text>
    </StepLayout>
  );
}

function StartersStep({ busy, onSaveStarters, polarity }: Props & { polarity: Polarity }) {
  const positive = polarity === "positive";
  const text = positive ? copy.onboarding.nourishing : copy.onboarding.draining;
  const [drafts, setDrafts] = useState<StarterDraft[]>(() =>
    emptyStarters(positive ? STARTERS.nourishing : STARTERS.draining),
  );
  const [tried, setTried] = useState(false);

  const next = () => {
    setTried(true);
    if (startersReady(drafts)) onSaveStarters(drafts, polarity);
  };

  return (
    <StepLayout
      title={text.title}
      body={text.body}
      footer={<Button label={copy.onboarding.next} busy={busy} onPress={next} />}
    >
      {drafts.map((draft, i) => (
        <StarterCard
          key={i}
          number={i + 1}
          draft={draft}
          polarity={polarity}
          placeholder={text.placeholders[i] ?? ""}
          showError={tried}
          onChange={(changed) => setDrafts((all) => all.map((d, j) => (j === i ? changed : d)))}
        />
      ))}
    </StepLayout>
  );
}

function ReadyStep({ name, checkInTime, busy, onFinish }: Props) {
  const { colors } = useTheme();
  const text = copy.onboarding.ready;
  return (
    <StepLayout
      title={text.greeting(name)}
      body={text.body(copy.time.label(checkInTime))}
      footer={<Button label={text.start} busy={busy} onPress={onFinish} />}
    >
      <View style={{ alignItems: "center", paddingVertical: spacing.xl }}>
        <ProgressRing progress={0.08} size={200} strokeWidth={18}>
          <Text variant="display" color={colors.primary}>
            {copy.onboarding.ready.level}
          </Text>
        </ProgressRing>
      </View>
    </StepLayout>
  );
}
