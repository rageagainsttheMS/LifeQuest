import { core } from "./0001_core";

export type Migration = { version: number; name: string; sql: string };

/**
 * In order. Never edit a migration once it has run on the phone: add a new one. Versions must
 * count up from 1 with no gaps (a test checks this).
 */
export const MIGRATIONS: Migration[] = [core];
