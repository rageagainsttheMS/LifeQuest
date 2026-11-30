import type { Migration } from "./index";

/**
 * Follow-up questions can take a free-text note as well as, or instead of, yes/no. SQLite can't
 * relax a NOT NULL column in place, so the table is rebuilt and its rows copied across. Nothing
 * references `follow_up_answers`, so dropping it is safe with foreign keys on. The note's length
 * is `LIMITS.answerNoteMax`, checked in the app.
 */
export const answerNotes: Migration = {
  version: 3,
  name: "answer_notes",
  sql: `
    CREATE TABLE follow_up_answers_new (
      entry_id    INTEGER NOT NULL REFERENCES check_in_entries (id) ON DELETE CASCADE,
      question_id INTEGER NOT NULL REFERENCES follow_up_questions (id),
      answer      INTEGER CHECK (answer IN (0, 1)),
      note        TEXT CHECK (note IS NULL OR length(trim(note)) > 0),
      PRIMARY KEY (entry_id, question_id),
      CHECK (answer IS NOT NULL OR note IS NOT NULL)
    );
    INSERT INTO follow_up_answers_new (entry_id, question_id, answer)
      SELECT entry_id, question_id, answer FROM follow_up_answers;
    DROP TABLE follow_up_answers;
    ALTER TABLE follow_up_answers_new RENAME TO follow_up_answers;
  `,
};
