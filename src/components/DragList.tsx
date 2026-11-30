import Feather from "@expo/vector-icons/Feather";
import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Animated, PanResponder, View } from "react-native";
import { spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";

type Props<T> = {
  items: T[];
  keyOf: (item: T, index: number) => string;
  /** Every row is this tall, so a drag distance maps to a number of places. */
  rowHeight: number;
  gap?: number;
  onMove: (from: number, to: number) => void;
  /** Draws a row. Put `handle` where the ⋮⋮ grip should go. */
  renderRow: (item: T, index: number, handle: ReactNode) => ReactNode;
  labels: { handle: string; moveUp: string; moveDown: string };
};

/**
 * A list you reorder by dragging each row's ⋮⋮ grip. The row follows your finger and drops into
 * the nearest place when you let go. Screen readers get "move up" and "move down" actions on the
 * grip instead. Uses React Native's own PanResponder, so it works inside a `Modal` sheet.
 */
export function DragList<T>({
  items,
  keyOf,
  rowHeight,
  gap = spacing.md,
  onMove,
  renderRow,
  labels,
}: Props<T>) {
  return (
    <View style={{ gap }}>
      {items.map((item, index) => (
        <DragRow
          key={keyOf(item, index)}
          index={index}
          count={items.length}
          stride={rowHeight + gap}
          height={rowHeight}
          onMove={onMove}
          labels={labels}
          render={(handle) => renderRow(item, index, handle)}
        />
      ))}
    </View>
  );
}

type RowProps = {
  index: number;
  count: number;
  stride: number;
  height: number;
  onMove: (from: number, to: number) => void;
  labels: Props<unknown>["labels"];
  render: (handle: ReactNode) => ReactNode;
};

function DragRow({ index, count, stride, height, onMove, labels, render }: RowProps) {
  const { colors } = useTheme();
  const [dy] = useState(() => new Animated.Value(0));
  const [dragging, setDragging] = useState(false);

  const responder = useMemo(() => {
    const end = (moved: number) => {
      dy.setValue(0);
      setDragging(false);
      const offset = Math.round(moved / stride);
      const to = Math.min(count - 1, Math.max(0, index + offset));
      if (to !== index) onMove(index, to);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      // Don't let the surrounding scroll view take over mid-drag.
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => setDragging(true),
      onPanResponderMove: (_event, gesture) => dy.setValue(gesture.dy),
      onPanResponderRelease: (_event, gesture) => end(gesture.dy),
      onPanResponderTerminate: () => end(0),
    });
  }, [count, dy, index, onMove, stride]);

  const handle = (
    <View
      {...responder.panHandlers}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={labels.handle}
      accessibilityActions={[
        { name: "moveUp", label: labels.moveUp },
        { name: "moveDown", label: labels.moveDown },
      ]}
      onAccessibilityAction={(e) => {
        const to = e.nativeEvent.actionName === "moveUp" ? index - 1 : index + 1;
        if (to >= 0 && to < count) onMove(index, to);
      }}
      hitSlop={8}
      style={{ width: 36, height: "100%", alignItems: "center", justifyContent: "center" }}
    >
      <Feather name="more-vertical" size={20} color={colors.textMuted} />
    </View>
  );

  return (
    <Animated.View
      style={{
        height,
        zIndex: dragging ? 1 : 0,
        elevation: dragging ? 6 : 0,
        opacity: dragging ? 0.9 : 1,
        transform: [{ translateY: dy }],
      }}
    >
      {render(handle)}
    </Animated.View>
  );
}
