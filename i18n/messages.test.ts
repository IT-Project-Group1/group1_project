import { describe, expect, it } from "vitest";
import { createTranslator } from "next-intl";
import en from "@/messages/en.json";
import nl from "@/messages/nl.json";
import deAT from "@/messages/de-AT.json";

function flatten(messages: Record<string, unknown>, prefix = ""): Record<string, string> {
  return Object.fromEntries(Object.entries(messages).flatMap(([key, value]) => {
    const path = `${prefix}${key}`;
    return typeof value === "string" ? [[path, value]] : Object.entries(flatten(value as Record<string, unknown>, `${path}.`));
  }));
}
const english = flatten(en);
const parameters = (message: string) => [...new Set([...message.matchAll(/\{(\w+)(?=[},])/g)].map(match => match[1]))].sort();
const tags = (message: string) => [...new Set([...message.matchAll(/<(\w+)>/g)].map(match => match[1]))].sort();

describe("language catalogues", () => {
  it.each(Object.entries({ en, nl, "de-AT": deAT }))("%s has complete keys and valid translated messages", (locale, messages) => {
    const translated = flatten(messages);
    expect(Object.keys(translated).sort()).toEqual(Object.keys(english).sort());
    const t = createTranslator({ locale, messages, onError(error) { throw error; } });
    for (const [key, message] of Object.entries(translated)) {
      expect(message.trim(), key).not.toBe("");
      expect(parameters(message), key).toEqual(parameters(english[key]));
      expect(tags(message), key).toEqual(tags(english[key]));
      for (const count of [0, 1, 2]) {
        const values = Object.fromEntries([
          ...parameters(message).map(name => [name, count]),
          ...tags(message).map(name => [name, (chunks: React.ReactNode) => chunks]),
        ]);
        expect(() => t.rich(key as Parameters<typeof t.rich>[0], values), key).not.toThrow();
      }
    }
  });
});
