"use client";
import { onlineTesting } from "@/lib/config/environment";
import { createCloudScheduleProvider } from "./cloud-provider";
import { createEmulatorScheduleProvider } from "./emulator-provider";
export function createScheduleProvider() { return onlineTesting() ? createCloudScheduleProvider() : createEmulatorScheduleProvider(); }
