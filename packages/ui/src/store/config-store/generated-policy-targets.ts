import { loadMihomoYaml } from "@subboost/core/config/yaml-schema";
import { buildPolicyTargetContext } from "@subboost/core/generator/policy-targets";
import { isSubscriptionInfoNodeName } from "@subboost/core/subscription/info-node-name";

export type GeneratedPolicyTargetContext = ReturnType<typeof buildPolicyTargetContext>;

export function sameGeneratedPolicyTargetContext(
  previous: GeneratedPolicyTargetContext | undefined,
  next: GeneratedPolicyTargetContext | undefined,
): boolean {
  if (previous === next) return true;
  if (!previous || !next || previous.fallbackPolicyTarget !== next.fallbackPolicyTarget) return false;
  return previous.availablePolicyTargets.length === next.availablePolicyTargets.length
    && previous.availablePolicyTargets.every((target, index) => target === next.availablePolicyTargets[index]);
}

/** Prefer the routing names used before presentation changes the emitted group names. */
export function getGeneratedPolicyTargetContext(yaml: string | undefined, context?: GeneratedPolicyTargetContext) {
  if (!yaml?.trim()) return undefined;
  if (context) return context;
  try {
    const config = loadMihomoYaml(yaml) as Record<string, unknown> | null;
    if (!config || !Array.isArray(config["proxy-groups"]) || !Array.isArray(config.proxies)) return undefined;
    const names = (items: unknown[]) => items.flatMap((item) => {
      if (!item || typeof item !== "object" || !("name" in item) || typeof item.name !== "string") return [];
      return [item.name];
    });
    return buildPolicyTargetContext(
      names(config["proxy-groups"]),
      names(config.proxies).filter((name) => !isSubscriptionInfoNodeName(name)),
    );
  } catch {
    return undefined;
  }
}
