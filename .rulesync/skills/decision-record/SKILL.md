---
name: decision-record
description: Writes a decision record in docs/adr. Use when a choice about the site needs its reason written down, when a record's status changes, when a new decision replaces an old one, and when asked for an ADR. Reach for it even when the ask is only "note why we did this", and to judge whether something is a decision at all. Wins over general documentation skills for files in docs/adr.
---

# Decision record

[docs/adr/README.md](../../../docs/adr/README.md) owns the rules: when to write a record, how the status changes, the ten language rules and the word list. Read it first, then copy `docs/adr/template.md`, which follows MADR 4.0.0.

## 1. Is it a decision?

Name the other option that was really considered. If you cannot, there is no record to write. A bug fix, a description of the code and a to-do are not decisions either. Say so and stop.

## 2. Find the reason

Take it from what somebody said, in a brief, a pull request or a chat. If nobody gave a reason, ask. Do not supply one that sounds right.

## 3. Write the record

- One decision, one record. Split a record whose title needs "and".
- Take the next free number after the highest in the folder and in the open pull requests.
- Start as `proposed`. Only the owner of the site makes it `accepted`.

## 4. Prove the confirmation

The Confirmation section holds a command or a test. Run it before you commit:

1. It passes now.
2. It fails when the decision is broken. Break it on purpose once, then undo that.

A command that prints nothing in both cases proves nothing.

## 5. Finish

- Check each sentence against the ten language rules, and count the words in the longest ones.
- Add the row to the table in `docs/adr/README.md`.
- When the record replaces an older one, change only the status line of the older one.
