import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const file = readFileSync(new URL("../src/small-things/code/answer-questions.html", import.meta.url), "utf8");
const [, code] = file.match(/<script type="module">\n([\s\S]*?)\n {2}const MESSAGES/);
const { piecesOf, replyOf } = new Function(`${code}\nreturn { piecesOf, replyOf };`)();
const questionsOf = (message) => piecesOf(message).flatMap(({ question }) => question ?? []);

const QUESTIONS = [
  ["no question", "See you on Friday. Bring a coat!", []],
  ["one question", "Hey! Are you coming?", ["Are you coming?"]],
  ["three questions between other sentences", "Hey! It is on. Are you coming? Can you bring it? Great. And does Sam eat fish?", ["Are you coming?", "Can you bring it?", "And does Sam eat fish?"]],
  ["nine questions", "a? ".repeat(9), Array(9).fill("a?")],
  ["a mark in an address", "Look at https://example.com/find?seat=42 first. Is it free?", ["Is it free?"]],
  ["an address that ends in a mark", "Look: https://example.com/find?", []],
  ["more than one mark", "You did what?! And then?? Wow!", ["You did what?!", "And then??"]],
  ["two questions with one mark", "Are you coming, and can you bring it?", ["Are you coming, and can you bring it?"]],
  ["small letters", "are you coming? can you bring it?", ["are you coming?", "can you bring it?"]],
  ["a question without a mark", "are you coming\ncan you bring it?", ["can you bring it?"]],
  ["Spanish", "Hola, ¿vienes el viernes? ¿Traes pan?", ["¿vienes el viernes?", "¿Traes pan?"]],
  ["Arabic", "مرحبا. هل ستأتي؟ هل تحضر الخبز؟", ["هل ستأتي؟", "هل تحضر الخبز؟"]],
  ["Chinese", "你好。你来吗？要带什么？好的。", ["你来吗？", "要带什么？"]],
  ["a question that somebody else asked", "She said “why?” and left. Do you know?", ["Do you know?"]],
  ["a short form with a dot", "Is Dr. Lee coming at 3.30? Is 3 p.m. better?", ["Is Dr. Lee coming at 3.30?", "Is 3 p.m. better?"]],
  ["a short form before a capital letter", "Great. Are you coming at 7 p.m. Friday?", ["Are you coming at 7 p.m. Friday?"]],
  ["marks alone", "?? ?", []],
  ["an emoji after the mark", "Coming? 🎉 Yes!", ["Coming?"]],
  ["an emoji before the question", "Yes! 🎉 Ok? 👩‍🍳 Who cooks?", ["Ok?", "Who cooks?"]],
  ["brackets", "Dinner is on (are you coming?) and so is the film.", []],
];
for (const [name, message, questions] of QUESTIONS)
  test(`finds the questions: ${name}`, () => {
    assert.deepEqual(questionsOf(message), questions);
    assert.equal(piecesOf(message).map(({ text, question }) => text ?? question).join(""), message, "a letter of the message is lost");
  });

const three = (...answers) => ["Are you coming?", "Can you bring it?", "Does Sam eat fish?"].map((question, i) => ({ question, answer: answers[i] }));

test("all answers become one text, with a full stop where none is written", () => {
  assert.deepEqual(replyOf(three("Yes, from seven", "Sure!", "He does")), [{ quote: "", text: "Yes, from seven. Sure! He does" }]);
});

test("a short answer brings its question along while others stay open", () => {
  assert.deepEqual(replyOf(three("", "Sure", "")), [{ quote: "Can you bring it?", text: "Sure" }]);
  assert.deepEqual(replyOf(three("Yes, and I can bring it", "", "No")), [{ quote: "", text: "Yes, and I can bring it" }, { quote: "Does Sam eat fish?", text: "No" }]);
});

test("what is written without a question comes last", () => {
  assert.deepEqual(replyOf(three("Yes", "No", "Yes"), "See you!"), [{ quote: "", text: "Yes. No. Yes. See you!" }]);
  assert.deepEqual(replyOf([], "Hello"), [{ quote: "", text: "Hello" }]);
  assert.deepEqual(replyOf(three("", "", "")), []);
});
