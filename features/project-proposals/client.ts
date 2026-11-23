"use client";

import { createEmulatorProposalProvider } from "./emulator-provider";

export function getProposalProvider() {
  return createEmulatorProposalProvider();
}
