"use client";

import { createEmulatorProposalProvider } from "./emulator-provider";
import { createCloudProposalProvider } from "./cloud-provider";
import { onlineTesting } from "@/lib/config/environment";

export function getProposalProvider() {
  return onlineTesting() ? createCloudProposalProvider() : createEmulatorProposalProvider();
}
