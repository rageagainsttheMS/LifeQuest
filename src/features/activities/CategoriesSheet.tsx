import Feather from "@expo/vector-icons/Feather";
import { useState } from "react";
import { Alert, Pressable, TextInput, View } from "react-native";
import { DragList } from "@/components/DragList";
import { Sheet } from "@/components/Sheet";
import { Text } from "@/components/Text";
import type { Category } from "@/db/repos/activities";
import { moveItem } from "@/domain/activities";
import { LIMITS } from "@/domain/limits";
import { copy } from "@/lib/copy/en";
import { fonts, radius, spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";

type Props = {
  visible: boolean;
  categories: Category[];
  onRename: (id: number, name: string) => void;
  onRemove: (id: number) => void;
  onReorder: (ids: number[]) => void;
  onClose: () => void;
};

const ROW = 64;

/** Rename, reorder and remove categories. No design, so it follows the editor's style. */
export function CategoriesSheet({
  visible,
  categories,
  onRename,
  onRemove,
  onReorder,
  onClose,
}: Props) {
  const { colors } = useTheme();
  const text = copy.activities.categories;
  // Local order, so a drag shows at once while the save runs. Start again from the saved order
  // whenever it changes (React's "adjust state when a prop changes" pattern, without an effect).
  const [order, setOrder] = useState(categories);
  const [source, setSource] = useState(categories);
  if (source !== categories) {
    setSource(categories);
    setOrder(categories);
  }

  return (
    <Sheet visible={visible} title={text.title} onClose={onClose} closeLabel={text.done}>
      <Text muted>{order.length === 0 ? text.empty : text.help}</Text>
      <DragList
        items={order}
        keyOf={(c) => String(c.id)}
        rowHeight={ROW}
        onMove={(from, to) => {
          const next = moveItem(order, from, to);
          setOrder(next);
          onReorder(next.map((c) => c.id));
        }}
        labels={{
          handle: copy.activities.editor.moveQuestion,
          moveUp: copy.activities.editor.moveUp,
          moveDown: copy.activities.editor.moveDown,
        }}
        renderRow={(category, _index, handle) => (
          <View
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              paddingHorizontal: spacing.sm,
              borderRadius: radius.md,
              backgroundColor: colors.background,
            }}
          >
            {handle}
            <TextInput
              maxFontSizeMultiplier={1.3}
              defaultValue={category.name}
              accessibilityLabel={text.rename}
              maxLength={LIMITS.categoryNameMax}
              onEndEditing={(e) => {
                const name = e.nativeEvent.text.trim();
                if (name && name !== category.name) onRename(category.id, name);
              }}
              style={{
                flex: 1,
                height: "100%",
                color: colors.text,
                fontFamily: fonts.bold,
                fontSize: 18,
              }}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={text.remove}
              hitSlop={8}
              onPress={() =>
                Alert.alert(text.removeTitle(category.name), text.removeBody, [
                  { text: copy.common.cancel, style: "cancel" },
                  { text: text.remove, style: "destructive", onPress: () => onRemove(category.id) },
                ])
              }
              style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
            >
              <Feather name="x" size={22} color={colors.text} />
            </Pressable>
          </View>
        )}
      />
    </Sheet>
  );
}
