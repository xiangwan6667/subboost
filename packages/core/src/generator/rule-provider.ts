import { DEFAULT_RULE_PROVIDER_BASE_URL, DEFAULT_RULE_PROVIDER_DOWNLOAD_BASE_URL } from "../rules/provider-config";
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
    // Official rule sets must be fetchable before the selected proxy is usable.
    ...(baseUrl === DEFAULT_RULE_PROVIDER_BASE_URL || baseUrl === DEFAULT_RULE_PROVIDER_DOWNLOAD_BASE_URL
      ? { proxy: "DIRECT" }
      : {}),
  };
}
