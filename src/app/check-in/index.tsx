import { router } from "expo-router";
import { Button } from "@/components/Button";
import { Placeholder } from "@/components/Placeholder";
import { copy } from "@/lib/copy/en";

export default function CheckInScreen() {
  return (
    <Placeholder title={copy.screens.checkIn} milestone="M5">
      <Button label={copy.common.close} variant="outline" onPress={() => router.back()} />
    </Placeholder>
  );
}
