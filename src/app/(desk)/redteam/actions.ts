"use server";

import { runRedTeam, type RedTeamResult } from "@/lib/redteam";

/** Evaluate an attacker-controlled string against every defensive layer. */
export async function evaluateRedTeam(
  input: string,
  agentName: string,
): Promise<RedTeamResult> {
  return runRedTeam(input, agentName);
}
