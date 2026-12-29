---
status: accepted
date: 2026-12-27
decision-makers: Jason
---

# 0004 - Show working flows, not only pictures

## Context and Problem Statement

Each company page shows a product that Jason worked on. What can the reader use there?

## Decision Drivers

- A reader learns more from a product that works than from a picture of it.
- The flow must follow the product as it was in one named year.

## Considered Options

- Pictures of the product
- Working flows from the real product

## Decision Outcome

Chosen option: "Working flows from the real product", because a picture does not show how a product behaves.

The rules:

- Each flow follows the product as it was in one named year.
- The reader can complete the flow, from the first screen to the last.
- The flow uses sample data, not the data of real people.
- The flow sends nothing and stores nothing.
- The flow does not ask for real payment data.

### Consequences

- Good, because the reader can use the work.
- Bad, because each flow needs research before a builder can start.
- Bad, because some work has no public screen. The page tells about that work in words.

### Confirmation

Complete each flow with the pointer. Then complete it with the keyboard. Open the network panel of the browser. The decision holds if the flow sends no request with form data.

## More Information

The first example is the backing of a project on kickstarter.com as it was in July 2025.
