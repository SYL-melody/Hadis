import type { PermissionRule } from "../contracts/permissions.js";
import { isWithin } from "./workspace-read.js";

export interface StoredPermissionRule extends PermissionRule { identity: string }

export function matchingPermissions(rules: StoredPermissionRule[], target: string) {
  return rules.filter((rule) => rule.root === target || (rule.includeDescendants && isWithin(rule.root, target)))
    .sort((first, second) => second.root.length - first.root.length || first.kind.localeCompare(second.kind));
}
