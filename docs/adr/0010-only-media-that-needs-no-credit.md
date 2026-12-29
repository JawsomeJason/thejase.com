---
status: proposed
date: 2026-12-27
decision-makers: Jason
---

# 0010 - Use only footage, pictures and sound that need no credit

## Context and Problem Statement

The site needs footage, photos and sound. Which licenses may the site use?

## Decision Drivers

- The pages have no place for credit lines.
- The license of each file must permit its use.

## Considered Options

- Files with a license that needs a credit, such as CC BY
- Only files with a license that needs no credit

## Decision Outcome

Chosen option: "Only files that need no credit", because a credit line under each picture would draw the eye away from the work.

The rules:

- Use CC0, or a license that asks for no attribution.
- Before a file goes in, write down its address and its license.
- Do not offer a bare clip for download.

### Consequences

- Good, because no page needs a credit line.
- Bad, because there is less footage to choose from.

### Confirmation

The command prints nothing.

```sh
grep -rnE 'CC[ -]BY' src/exhibits src/assets src/content/deck.json
```

A person must also read the source of each new file.
