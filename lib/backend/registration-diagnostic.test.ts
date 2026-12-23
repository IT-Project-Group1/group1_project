import { expect, it } from "vitest";
import { registrationErrorFields } from "./registration-diagnostic";
it("keeps recognised exception types and codes without copying error content", () => {
  expect(registrationErrorFields(Object.assign(new TypeError("private content"), { code: 7 }))).toEqual({ exceptionType: "TypeError", errorCode: 7 });
});
it("discards arbitrary names, codes and nested private information", () => {
  expect(registrationErrorFields({ name: "private-name", code: "private-token", password: "private-password", email: "private-email", stack: "private-stack" })).toEqual({ exceptionType: "Error", errorCode: "unknown" });
});
