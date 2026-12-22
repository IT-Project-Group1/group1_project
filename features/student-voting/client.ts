"use client";
import { onlineTesting } from "@/lib/config/environment";
import { createCloudVotingProvider } from "./cloud-provider";
import { createEmulatorVotingProvider } from "./emulator-provider";
export function createVotingProvider() { return onlineTesting() ? createCloudVotingProvider() : createEmulatorVotingProvider(); }
