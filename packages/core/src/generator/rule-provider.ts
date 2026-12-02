import type { RuleProvider } from "../types/config";
import type { ProxyGroupRule } from "./proxy-group-modules";

export function buildBuiltinRuleProvider(
  rule: Pick<ProxyGroupRule, "id" | "behavior" | "path">,
  baseUrl: string,
): RuleProvider {
  return {
    type: "http",
    behavior: rule.behavior,
    url: `${baseUrl}/${rule.path}`,
    path: `./ruleset/${rule.id}.mrs`,
    interval: 86400,
    format: "mrs",
  };
}
