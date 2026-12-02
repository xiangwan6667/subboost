import { DEFAULT_RULE_PROVIDER_BASE_URL, DEFAULT_RULE_PROVIDER_DOWNLOAD_BASE_URL } from "../rules/provider-config";
import type { ClashConfig, RuleProvider } from "../types/config";
import type { ProxyGroupRule } from "./proxy-group-modules";

export function buildBuiltinRuleProvider(
  rule: Pick<ProxyGroupRule, "id" | "behavior" | "path">,
  baseUrl: string,
): RuleProvider {
  const downloadBaseUrl = baseUrl === DEFAULT_RULE_PROVIDER_BASE_URL ? DEFAULT_RULE_PROVIDER_DOWNLOAD_BASE_URL : baseUrl;
  return {
    type: "http",
    behavior: rule.behavior,
    url: `${downloadBaseUrl}/${rule.path}`,
    path: `./ruleset/${rule.id}.mrs`,
    interval: 86400,
    format: "mrs",
    // Official rule sets must be fetchable before the selected proxy is usable.
    ...(downloadBaseUrl === DEFAULT_RULE_PROVIDER_DOWNLOAD_BASE_URL ? { proxy: "DIRECT" } : {}),
  };
}

export function addRuleProviderDownloadFallback(config: ClashConfig, proxyTarget: string): ClashConfig {
  const groups = config["proxy-groups"] ?? [];
  const proxies = config.proxies ?? [];
  const proxyProviderNames = Object.keys(config["proxy-providers"] ?? {});
  const providers = Object.entries(config["rule-providers"] ?? {});
  if (
    proxyTarget === "DIRECT" || proxyTarget === "REJECT" ||
    (!proxies.length && !proxyProviderNames.length) ||
    !providers.some(([, provider]) => provider.proxy === "DIRECT")
  ) return config;

  const usedNames = new Set([
    ...groups.map((group) => group.name),
    ...proxies.map((proxy) => proxy.name),
    ...proxyProviderNames,
  ]);
  const baseName = "SubBoost Rule Providers";
  let name = baseName;
  for (let suffix = 2; usedNames.has(name); suffix += 1) name = `${baseName} (${suffix})`;

  return {
    ...config,
    "rule-providers": Object.fromEntries(providers.map(([id, provider]) => [
      id, provider.proxy === "DIRECT" ? { ...provider, proxy: name } : provider,
    ])),
    "proxy-groups": [...groups, {
      name,
      type: "fallback",
      proxies: ["DIRECT", proxyTarget],
      url: `${DEFAULT_RULE_PROVIDER_DOWNLOAD_BASE_URL}/geosite/private.mrs`,
      "expected-status": "200",
      timeout: 3000,
      interval: 60,
      lazy: true,
      hidden: true,
    }],
  };
}
