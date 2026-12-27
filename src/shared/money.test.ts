import { describe, expect, it } from "vitest";
import { formatTyping, parseMoney } from "./money";

describe("formatTyping", () => {
  it.each([
    ["", ""],
    ["0", "0"],
    ["00,000", "00,000"],
    ["300,000", "300,000"],
    ["1000", "1,000"],
    ["12,3456", "123,456"],
    ["$1234567.891", "1,234,567.89"],
    ["85000.", "85,000."],
    [".5", ".5"],
    ["abc", ""],
  ])("%j becomes %j", (typed, shown) => expect(formatTyping(typed)).toBe(shown));
});

describe("parseMoney", () => {
  it.each([
    ["", null],
    [".", null],
    ["85,000.50", 85_000.5],
    ["0", 0],
  ])("%j is %j", (text, value) => expect(parseMoney(text)).toBe(value));
});
