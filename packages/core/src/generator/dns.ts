import { DEFAULT_BASE_CONFIG } from "../config/base-template";
import type { ClashConfig } from "../types/config";
import { buildBuiltinRuleProvider } from "./rule-provider";

export const DEFAULT_DNS_CONFIG = DEFAULT_BASE_CONFIG.dns;

const ruleSetPrefix = "rule-set:";
// Saved editor templates used DNS-only rule providers before the switch to geosite.
const legacyProxyDns = ["https://1.1.1.1/dns-query#Proxy","https://8.8.8.8/dns-query#Proxy"];
const legacyDirectDns = ["https://223.5.5.5/dns-query#DIRECT","https://1.12.12.12/dns-query#DIRECT"];
const legacyPolicy = {
  "rule-set:google-gemini,openai,anthropic,category-ai-chat-!cn,youtube,google": legacyProxyDns,
  "rule-set:private,geolocation-cn": legacyDirectDns,
  "rule-set:geolocation-!cn": legacyProxyDns,
  "rule-set:cn": legacyDirectDns,
};
// Older editor exports could lose all YAML comments on save.
export function hasLegacyDefaultDnsPolicy(config: ClashConfig): boolean {
  const policy = config.dns?.["nameserver-policy"];
  return !!policy && Object.entries(legacyPolicy).every(([selector, servers]) =>
    JSON.stringify(policy[selector]) === JSON.stringify(servers));
}

const defaultDnsRuleSets = new Set(
  Object.keys(legacyPolicy)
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
  const groups = [...(config["proxy-groups"] ?? [])];
  const resolvedRuleSets = new Map<string, string>();
  let resolvedProxyTarget: string | undefined;

  function resolveRuleSet(id: string): string {
    if (!defaultDnsRuleSets.has(id)) {
      if (!Object.hasOwn(providers, id)) throw new Error(`DNS 分流引用了不存在的规则集：${id}`);
      return id;
    }
    const resolved = resolvedRuleSets.get(id);
    if (resolved) return resolved;

    const path = `geosite/${id}.mrs`;
    const existing = providers[id];
    if (existing?.url === `${providerBaseUrl}/${path}` && existing.behavior === "domain" && existing.format === "mrs") return id;

    // DNS may still need a provider when its routing rule was disabled or replaced.
    const preferredName = `subboost-dns-${id}`;
    let name = preferredName;
    for (let suffix = 2; Object.hasOwn(providers, name); suffix += 1) name = `${preferredName}-${suffix}`;
    providers[name] = buildBuiltinRuleProvider({ id: name, behavior: "domain", path }, providerBaseUrl);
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

  const bootstrap: Record<string, string[]> = {};
  const explicitHosts = new Set(Object.keys(policy).map((key) => key.toLowerCase()));
  function addBootstrapHost(host: string) {
    if (dns?.nameserver?.length && !explicitHosts.has(host)) bootstrap[host] = dns.nameserver;
  }

  const resolvedPolicy = Object.fromEntries(Object.entries(policy).map(([selector, servers]) => [
    selector.startsWith(ruleSetPrefix)
      ? ruleSetPrefix + selector.slice(ruleSetPrefix.length).split(",").map(resolveRuleSet).join(",")
      : selector,
    Array.isArray(servers)
      ? servers.map((server) => typeof server === "string" ? resolveServer(server) : server)
      : typeof servers === "string" ? resolveServer(servers) : servers,
  ]));
  for (const provider of Object.values(providers)) {
    if (provider.type !== "http" || !provider.url || !URL.canParse(provider.url)) continue;
    const { protocol, hostname, pathname } = new URL(provider.url);
    if (!["http:", "https:"].includes(protocol) || /^[\d.]+$/.test(hostname) || hostname.startsWith("[")) continue;
    addBootstrapHost(hostname);
    if (hostname === "github.com" && /^\/[^/]+\/[^/]+\/raw\//.test(pathname)) addBootstrapHost("raw.githubusercontent.com");
  }
  return {
    ...config,
    dns: { ...dns, "nameserver-policy": { ...bootstrap, ...resolvedPolicy } },
    "rule-providers": providers,
    "proxy-groups": groups,
  };
}
