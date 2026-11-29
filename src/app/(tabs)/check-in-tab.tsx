import { Redirect } from "expo-router";

// The tab bar's check-in button opens the check-in modal directly. This only runs on a deep link.
export default function CheckInTab() {
  return <Redirect href="/check-in" />;
}
