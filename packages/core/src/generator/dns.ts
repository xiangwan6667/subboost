import { DEFAULT_BASE_CONFIG } from "../config/base-template";
import { DEFAULT_RULE_PROVIDER_BASE_URL, DEFAULT_RULE_PROVIDER_DOWNLOAD_BASE_URL } from "../rules/provider-config";
import type { ClashConfig } from "../types/config";
import { buildBuiltinRuleProvider } from "./rule-provider";

export const DEFAULT_DNS_CONFIG = DEFAULT_BASE_CONFIG.dns;

const ruleSetPrefix = "rule-set:";
const defaultDnsRuleSets = new Set(
  Object.keys(DEFAULT_DNS_CONFIG["nameserver-policy"] ?? {})
    .filter((selector) => selector.startsWith(ruleSetPrefix))
    .flatMap((selector) => selector.slice(ruleSetPrefix.length).split(",")),
);

export function resolveDefaultDnsPolicy(
  config: ClashConfig,
  proxyTarget: string,
  providerBaseUrl: string,
): ClashConfig {
  const dns = config.dns;
  const policy = dns?.["nameserver-policy"];
  if (dns?.enable === false || !policy || typeof policy !== "object" || Array.isArray(policy)) return config;

  const providers = { ...config["rule-providers"] };
  const effectiveBaseUrl = providerBaseUrl === DEFAULT_RULE_PROVIDER_BASE_URL
    ? DEFAULT_RULE_PROVIDER_DOWNLOAD_BASE_URL
    : providerBaseUrl;
  if (effectiveBaseUrl !== providerBaseUrl) {
    const originalPrefix = `${providerBaseUrl}/`;
    for (const [name, provider] of Object.entries(providers)) {
      // Use the template's direct GitHub download host for the same data files.
      if (provider.url?.startsWith(originalPrefix)) {
        providers[name] = { ...provider, url: `${effectiveBaseUrl}/${provider.url.slice(originalPrefix.length)}` };
      }
    }
  }
  const groups = [...(config["proxy-groups"] ?? [])];
  const resolvedRuleSets = new Map<string, string>();
  let resolvedProxyTarget: string | undefined;

  function resolveRuleSet(id: string): string {
    if (!defaultDnsRuleSets.has(id)) return id;
    const resolved = resolvedRuleSets.get(id);
    if (resolved) return resolved;

    const url = `${effectiveBaseUrl}/geosite/${id}.mrs`;
    const existing = providers[id];
    if (existing?.url === url && existing.behavior === "domain" && existing.format === "mrs") return id;

    // DNS may still need a provider when its routing rule was disabled or replaced.
    const preferredName = `subboost-dns-${id}`;
    let name = preferredName;
    for (let suffix = 2; Object.hasOwn(providers, name); suffix += 1) name = `${preferredName}-${suffix}`;
    providers[name] = buildBuiltinRuleProvider({ id: name, behavior: "domain", path: `geosite/${id}.mrs` }, effectiveBaseUrl);
    resolvedRuleSets.set(id, name);
    return name;
  }

  function resolveServer(server: string): string {
    return server.replace(/#Proxy(?=&|$)/, () => {
      if (!resolvedProxyTarget) {
        resolvedProxyTarget = proxyTarget;
        // Mihomo splits the decoded DNS fragment on "&" and "=".
        if (/[&=]/.test(proxyTarget)) {
          const used = new Set([
            ...groups.map((group) => group.name),
            ...(config.proxies ?? []).map((proxy) => proxy.name),
          ]);
          let alias = "SubBoost DNS";
          for (let suffix = 2; used.has(alias); suffix += 1) alias = `SubBoost DNS (${suffix})`;
          groups.push({ name: alias, type: "select", proxies: [proxyTarget], hidden: true });
          resolvedProxyTarget = alias;
        }
      }
      return `#${encodeURIComponent(resolvedProxyTarget)}`;
    });
  }

  const resolvedPolicy = Object.fromEntries(Object.entries(policy).map(([selector, servers]) => [
    selector.startsWith(ruleSetPrefix)
      ? ruleSetPrefix + selector.slice(ruleSetPrefix.length).split(",").map(resolveRuleSet).join(",")
      : selector,
    Array.isArray(servers)
      ? servers.map((server) => typeof server === "string" ? resolveServer(server) : server)
      : typeof servers === "string" ? resolveServer(servers) : servers,
  ]));
  return {
    ...config,
    dns: { ...dns, "nameserver-policy": resolvedPolicy },
    "rule-providers": providers,
    "proxy-groups": groups,
  };
}
