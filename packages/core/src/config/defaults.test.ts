import { describe, expect, it } from "vitest";
import { SUBBOOST_TEMPLATE_CONFIG_SCHEMA } from "../templates/config-template";
import { loadMihomoYaml } from "./yaml-schema";
import {
  DEFAULT_BASE_CONFIG_YAML,
  DEFAULT_SUBBOOST_CONFIG,
  buildDefaultBaseConfigPatch,
  buildDefaultSubBoostTemplateConfig,
  buildDefaultUserConfig,
} from "./defaults";

describe("default config builders", () => {
  it("builds user config from the requested template and default runtime knobs", () => {
    const config = buildDefaultUserConfig("minimal");

    expect(config).toMatchObject({
      autoSelectStrategy: "url-test",
      testUrl: DEFAULT_SUBBOOST_CONFIG.testUrl,
      testInterval: DEFAULT_SUBBOOST_CONFIG.testInterval,
      ruleProviderBaseUrl: DEFAULT_SUBBOOST_CONFIG.ruleProviderBaseUrl,
      cnIpNoResolve: true,
      experimentalCnUseCnRuleSet: true,
      dnsYaml: "",
      mixedPort: 7890,
      allowLan: false,
    });
    expect(config.enabledGroups).toContain("select");
    expect(config.enabledRules).toEqual(config.enabledGroups);
    expect(config.customRules).not.toBe(DEFAULT_SUBBOOST_CONFIG.customRules);
    expect(config.ruleOrder).not.toBe(DEFAULT_SUBBOOST_CONFIG.ruleOrder);
  });

  it("builds the base Clash patch with optional overrides", () => {
    const patch = buildDefaultBaseConfigPatch({
      mixedPort: 12345,
      allowLan: true,
    });

    expect(patch).toMatchObject({
      "mixed-port": 12345,
      "allow-lan": true,
      mode: "rule",
      "log-level": "warning",
      ipv6: false,
      "keep-alive-interval": 30,
      "keep-alive-idle": 600,
      tun: {
        enable: true,
        stack: "mixed",
        mtu: 9000,
        "route-exclude-address": ["192.168.0.0/16", "10.0.0.0/8", "172.16.0.0/12"],
        "strict-route": true,
        "dns-hijack": ["any:53", "tcp://any:53"],
      },
      profile: {
        "store-selected": true,
        "store-fake-ip": true,
      },
      sniffer: {
        enable: true,
        "skip-domain": ["Mijia Cloud", "+.push.apple.com"],
      },
    });
    expect(patch.dns).toMatchObject({
      enable: true,
      listen: "127.0.0.1:1053",
      "prefer-h3": false,
      "respect-rules": true,
      nameserver: ["system", "https://223.5.5.5/dns-query", "https://doh.pub/dns-query"],
      "proxy-server-nameserver": ["https://223.5.5.5/dns-query", "https://doh.pub/dns-query"],
      "nameserver-policy": { "geosite:geolocation-!cn": ["tls://8.8.8.8", "tls://1.1.1.1"] },
    });
    expect(patch.dns).not.toHaveProperty("fallback");

    const defaultPatch = buildDefaultBaseConfigPatch();
    expect(defaultPatch).toMatchObject({
      "mixed-port": DEFAULT_SUBBOOST_CONFIG.mixedPort,
      "allow-lan": DEFAULT_SUBBOOST_CONFIG.allowLan,
    });
  });

  it("builds the full SubBoost template config with empty user customization fields", () => {
    const config = buildDefaultSubBoostTemplateConfig("full");

    expect(config).toMatchObject({
      schema: SUBBOOST_TEMPLATE_CONFIG_SCHEMA,
      template: "full",
      hiddenProxyGroups: [],
      customProxyGroups: [],
      proxyGroupAdvanced: {},
      proxyGroupAdvancedModeEnabled: false,
      customRuleSets: [],
      builtinRuleEdits: {},
      customRules: [],
      ruleOrder: [],
      dialerProxyGroups: [],
      proxyGroupNameOverrides: {},
      mixedPort: DEFAULT_SUBBOOST_CONFIG.mixedPort,
      allowLan: DEFAULT_SUBBOOST_CONFIG.allowLan,
      testUrl: DEFAULT_SUBBOOST_CONFIG.testUrl,
      testInterval: DEFAULT_SUBBOOST_CONFIG.testInterval,
      ruleProviderBaseUrl: DEFAULT_SUBBOOST_CONFIG.ruleProviderBaseUrl,
      dnsYaml: DEFAULT_BASE_CONFIG_YAML,
    });
    expect(config.enabledProxyGroups.length).toBeGreaterThan(0);
  });

  it("uses the same base configuration in the editor and generator", () => {
    expect(loadMihomoYaml(DEFAULT_BASE_CONFIG_YAML)).toEqual(buildDefaultBaseConfigPatch());
  });
});
