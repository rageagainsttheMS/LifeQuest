import Feather from "@expo/vector-icons/Feather";
import { useState } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { Alert, Pressable, ScrollView, TextInput, View } from "react-native";
import { Button } from "@/components/Button";
import { DragList } from "@/components/DragList";
import { SegmentedToggle } from "@/components/SegmentedToggle";
import { Sheet } from "@/components/Sheet";
import { Stepper } from "@/components/Stepper";
import { Text } from "@/components/Text";
import { TextField } from "@/components/TextField";
import type { Activity, Category } from "@/db/repos/activities";
import { activityInputSchema, stepMagnitude } from "@/domain/activities";
import type { ActivityInput, Polarity } from "@/domain/activities";
import { LIMITS } from "@/domain/limits";
import { copy } from "@/lib/copy/en";
import { fonts, radius, spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { emptyForm, toForm, toInput } from "./form";
import type { ActivityForm } from "./form";
import { ACTIVITY_ICONS } from "./icons";

type Props = {
  visible: boolean;
  /** The activity to edit, or null to add a new one. */
  activity: Activity | null;
  categories: Category[];
  busy: boolean;
  onSave: (input: ActivityInput) => void;
  onSetArchived?: (archived: boolean) => void;
  onCreateCategory: (name: string) => Promise<Category>;
  onClose: () => void;
};

const QUESTION_ROW = 64;
const text = copy.activities.editor;

/**
 * The Edit activity sheet (design 3), plus icon, category and archive in the same style. A `Modal`
 * drops its contents while closed, so the form starts fresh from `activity` each time it opens.
 */
export function ActivityEditor({ visible, activity, onClose, ...rest }: Props) {
  return (
    <Sheet visible={visible} title={activity ? text.editTitle : text.newTitle} onClose={onClose}>
      <EditorForm activity={activity} {...rest} />
    </Sheet>
  );
}

function EditorForm({
  activity,
  categories,
  busy,
  onSave,
  onSetArchived,
  onCreateCategory,
}: Omit<Props, "visible" | "onClose">) {
  const { colors } = useTheme();
  const { control, handleSubmit, setValue } = useForm<ActivityForm>({
    defaultValues: activity ? toForm(activity) : emptyForm(),
  });
  const questions = useFieldArray({ control, name: "questions", keyName: "key" });
  const [errors, setErrors] = useState<{ name?: boolean; questions?: Set<number> }>({});

  const polarity = useWatch({ control, name: "polarity" });
  const magnitude = useWatch({ control, name: "magnitude" });
  const positive = polarity === "positive";
  const pointsColor = positive ? colors.primary : colors.danger;

  const submit = handleSubmit((form) => {
    const input = toInput(form);
    const result = activityInputSchema.safeParse(input);
    if (!result.success) {
      const badQuestions = new Set<number>();
      let badName = false;
      for (const issue of result.error.issues) {
        if (issue.path[0] === "name") badName = true;
        if (issue.path[0] === "questions" && typeof issue.path[1] === "number") {
          badQuestions.add(issue.path[1]);
        }
      }
      setErrors({ name: badName, questions: badQuestions });
      return;
    }
    setErrors({});
    onSave(result.data);
  });

  return (
    <>
      <Controller
        control={control}
        name="name"
        render={({ field }) => (
          <TextField
            label={text.name}
            placeholder={text.namePlaceholder}
            value={field.value}
            onChangeText={field.onChange}
            maxLength={LIMITS.activityNameMax}
            error={errors.name ? text.errors.name : undefined}
            returnKeyType="done"
          />
        )}
      />

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: spacing.md,
        }}
      >
        <SegmentedToggle<Polarity>
          options={[
            { value: "positive", label: text.nourishing },
            { value: "negative", label: text.draining },
          ]}
          value={polarity}
          onChange={(value) => setValue("polarity", value)}
        />
        <Stepper
          display={copy.common.points(positive ? magnitude : -magnitude)}
          color={pointsColor}
          onDecrease={() => setValue("magnitude", stepMagnitude(magnitude, -1))}
          onIncrease={() => setValue("magnitude", stepMagnitude(magnitude, 1))}
          decreaseLabel={text.decrease}
          increaseLabel={text.increase}
          accessibilityLabel={text.pointsLabel}
        />
      </View>

      <Controller
        control={control}
        name="message"
        render={({ field }) => (
          <TextField
            label={positive ? text.successMessage : text.warningMessage}
            placeholder={positive ? text.successPlaceholder : text.warningPlaceholder}
            value={field.value}
            onChangeText={field.onChange}
            maxLength={LIMITS.messageMax}
            multiline
          />
        )}
      />

      <Controller
        control={control}
        name="icon"
        render={({ field }) => <IconPicker value={field.value} onChange={field.onChange} />}
      />

      <Controller
        control={control}
        name="categoryId"
        render={({ field }) => (
          <CategoryPicker
            categories={categories}
            value={field.value}
            onChange={field.onChange}
            onCreate={onCreateCategory}
          />
        )}
      />

      <View style={{ gap: spacing.md }}>
        <View style={{ gap: spacing.xs }}>
          <Text variant="label" muted>
            {text.questions}
          </Text>
          <Text muted>{text.questionsHelp}</Text>
        </View>
        <DragList
          items={questions.fields}
          keyOf={(field) => field.key}
          rowHeight={QUESTION_ROW}
          onMove={(from, to) => questions.move(from, to)}
          labels={{ handle: text.moveQuestion, moveUp: text.moveUp, moveDown: text.moveDown }}
          renderRow={(_field, index, handle) => (
            <View
              style={{
                flex: 1,
                flexDirection: "row",
                alignItems: "center",
                paddingHorizontal: spacing.sm,
                borderRadius: radius.md,
                backgroundColor: colors.background,
                borderWidth: errors.questions?.has(index) ? 2 : 0,
                borderColor: colors.danger,
              }}
            >
              {handle}
              <Controller
                control={control}
                name={`questions.${index}.text`}
                render={({ field }) => (
                  <TextInput
                    maxFontSizeMultiplier={1.3}
                    value={field.value}
                    onChangeText={field.onChange}
                    placeholder={text.questionPlaceholder}
                    placeholderTextColor={colors.textMuted}
                    accessibilityLabel={text.questions}
                    maxLength={LIMITS.questionMax}
                    style={{
                      flex: 1,
                      height: "100%",
                      color: colors.text,
                      fontFamily: fonts.bold,
                      fontSize: 18,
                    }}
                  />
                )}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={text.removeQuestion}
                onPress={() => questions.remove(index)}
                hitSlop={8}
                style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
              >
                <Feather name="x" size={22} color={colors.text} />
              </Pressable>
            </View>
          )}
        />
        {errors.questions && errors.questions.size > 0 ? (
          <Text variant="caption" color={colors.danger}>
            {text.errors.question}
          </Text>
        ) : null}
        {questions.fields.length < LIMITS.questionsMax ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => questions.append({ text: "" })}
            style={({ pressed }) => ({
              minHeight: 64,
              borderRadius: radius.md,
              borderWidth: 2,
              borderStyle: "dashed",
              borderColor: colors.panel,
              alignItems: "center",
              justifyContent: "center",
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <Text variant="bodyStrong" color={colors.onPrimaryTint} style={{ fontSize: 18 }}>
              {text.addQuestion}
            </Text>
          </Pressable>
        ) : null}
      </View>

      <Button label={copy.common.save} busy={busy} onPress={() => void submit()} />

      {activity && onSetArchived ? (
        activity.archived ? (
          <Button
            label={text.restore}
            variant="outline"
            disabled={busy}
            onPress={() => onSetArchived(false)}
          />
        ) : (
          <Button
            label={text.archive}
            variant="outline"
            disabled={busy}
            onPress={() =>
              Alert.alert(text.archive, text.archiveBody, [
                { text: copy.common.cancel, style: "cancel" },
                { text: text.archive, style: "destructive", onPress: () => onSetArchived(true) },
              ])
            }
          />
        )
      ) : null}
    </>
  );
}

function IconPicker({ value, onChange }: { value: string; onChange: (icon: string) => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      <Text variant="label" muted>
        {text.icon}
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: spacing.sm }}
        accessibilityRole="radiogroup"
      >
        {ACTIVITY_ICONS.map((icon) => {
          const selected = icon === value;
          return (
            <Pressable
              key={icon}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={copy.a11y.icon(icon)}
              onPress={() => onChange(icon)}
              style={{
                width: 52,
                height: 52,
                borderRadius: 26,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: selected ? colors.primaryTint : colors.background,
                borderWidth: 2,
                borderColor: selected ? colors.primary : "transparent",
              }}
            >
              <Feather
                name={icon}
                size={22}
                color={selected ? colors.onPrimaryTint : colors.textMuted}
              />
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

function CategoryPicker({
  categories,
  value,
  onChange,
  onCreate,
}: {
  categories: Category[];
  value: number | null;
  onChange: (id: number | null) => void;
  onCreate: (name: string) => Promise<Category>;
}) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");

  const add = async () => {
    if (!name.trim()) return;
    try {
      const category = await onCreate(name);
      onChange(category.id);
      setName("");
      setAdding(false);
    } catch {
      Alert.alert(text.errors.saveFailed);
    }
  };

  return (
    <View style={{ gap: spacing.sm }}>
      <Text variant="label" muted>
        {text.category}
      </Text>
      <View
        accessibilityRole="radiogroup"
        style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}
      >
        <Choice label={text.noCategory} selected={value === null} onPress={() => onChange(null)} />
        {categories.map((c) => (
          <Choice
            key={c.id}
            label={c.name}
            selected={value === c.id}
            onPress={() => onChange(c.id)}
          />
        ))}
        {adding ? null : (
          <Choice label={text.newCategory} selected={false} onPress={() => setAdding(true)} />
        )}
      </View>
      {adding ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <TextField
              accessibilityLabel={text.category}
              placeholder={text.newCategoryPlaceholder}
              value={name}
              onChangeText={setName}
              maxLength={LIMITS.categoryNameMax}
              autoFocus
              onSubmitEditing={add}
              returnKeyType="done"
            />
          </View>
          <Button label={text.addCategory} onPress={add} />
        </View>
      ) : null}
    </View>
  );
}

function Choice({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        minHeight: 44,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.pill,
        justifyContent: "center",
        borderWidth: 2,
        borderColor: selected ? colors.primary : colors.border,
        backgroundColor: selected ? colors.primary : colors.surface,
      }}
    >
      <Text variant="bodyStrong" color={selected ? colors.onPrimary : colors.text}>
        {label}
      </Text>
    </Pressable>
  );
}
