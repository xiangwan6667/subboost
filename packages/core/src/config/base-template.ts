import { loadMihomoYaml } from "./yaml-schema";
import type { ClashConfig, DNSConfig } from "../types/config";

export const DEFAULT_DNS_POLICY_COMMENT = "# SubBoost 自动关联下方 DNS 分流的内置规则集和 #Proxy。";

export const DEFAULT_BASE_CONFIG_YAML = `mixed-port: 7890
allow-lan: false
mode: rule
log-level: warning
ipv6: false
find-process-mode: strict
unified-delay: true
tcp-concurrent: true
keep-alive-interval: 30
keep-alive-idle: 600
geodata-mode: true
geodata-loader: memconservative
geosite-matcher: succinct

# 配置文件管理
profile: { store-selected: true, store-fake-ip: true }

geox-url:
  geoip:   "https://fastly.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/geoip.dat"
  geosite: "https://fastly.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/geosite.dat"
  mmdb:    "https://fastly.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/country.mmdb"

# ── TUN ───────────────────────────────────────────────────────
tun:
  enable: true
  stack: mixed
  device: mihomo
  dns-hijack: ["any:53", "tcp://any:53"]
  auto-detect-interface: true
  auto-route: true
  strict-route: true
  mtu: 9000
  route-exclude-address: ["192.168.0.0/16", "10.0.0.0/8", "172.16.0.0/12"]

# ── 嗅探 ──────────────────────────────────────────────────────
sniffer:
  enable: true
  sniff:
    HTTP:  { ports: [80, 8080-8880], override-destination: true }
    TLS:   { ports: [443, 8443] }
    QUIC:  { ports: [443, 8443] }
  skip-domain:
    - "Mijia Cloud"
    - "+.push.apple.com"

# ── DNS ───────────────────────────────────────────────────────
dns:
  enable: true
  listen: 127.0.0.1:1053
  ipv6: false
  prefer-h3: false
  enhanced-mode: fake-ip
  fake-ip-range: 198.18.0.1/16
  respect-rules: true
  fake-ip-filter:
    - "*.lan"
    - "*.local"
    - "+.stun.*.*"
    - "+.stun.*.*.*"
    - "time.*.com"
    - "+.xboxlive.com"
    - "+.nintendo.net"
    - "+.push.apple.com"
  proxy-server-nameserver:
    - https://223.5.5.5/dns-query
    - https://doh.pub/dns-query
  nameserver-policy:
    "geosite:cn,private":
      - https://223.5.5.5/dns-query
      - https://doh.pub/dns-query
    "geosite:geolocation-!cn":
      - "tls://8.8.8.8"
      - "tls://1.1.1.1"
  nameserver:
    - system
    - https://223.5.5.5/dns-query
    - https://doh.pub/dns-query`;

export const DEFAULT_BASE_CONFIG = loadMihomoYaml(DEFAULT_BASE_CONFIG_YAML) as ClashConfig & {
  "mixed-port": number;
  "allow-lan": boolean;
  dns: DNSConfig;
};
