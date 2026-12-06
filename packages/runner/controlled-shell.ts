export interface IsolationCheck {
  workspaceContained: boolean;
  environmentRestricted: boolean;
  networkRestricted: boolean;
  processTreeContained: boolean;
}

export type ShellIsolation =
  | { status: "disabled"; reason: "runner-unavailable" | "self-test-failed" }
  | { status: "verified" };

export async function checkShellIsolation(selfTest?: () => Promise<IsolationCheck>): Promise<ShellIsolation> {
  if (!selfTest) return { status: "disabled", reason: "runner-unavailable" };
  try {
    const result = await selfTest();
    if (
      result.workspaceContained === true &&
      result.environmentRestricted === true &&
      result.networkRestricted === true &&
      result.processTreeContained === true
    ) {
      return { status: "verified" };
    }
  } catch {
    // A runner that cannot complete the isolation checks is unavailable for controlled calls.
  }
  return { status: "disabled", reason: "self-test-failed" };
}

// This build has no platform executor. Exclude native fallbacks from direct,
// restored and Codemode tool loadouts, including the Windows Shell tool.
export const unmediatedTools = ["bash", "powershell", "write", "grep", "find", "ls"];
