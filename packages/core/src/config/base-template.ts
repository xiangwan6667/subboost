import { loadMihomoYaml } from "./yaml-schema";
import type { ClashConfig, DNSConfig } from "../types/config";

export const DEFAULT_DNS_POLICY_COMMENT = "# SubBoost 自动关联下方 DNS 分流的内置规则集和 #Proxy。";
export const DEFAULT_BASE_RULE_PROVIDER_URL = "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo";

export const DEFAULT_BASE_CONFIG_YAML = `# 基础配置
mixed-port: 7897
allow-lan: false
mode: rule
log-level: info
unified-delay: true
tcp-concurrent: true
find-process-mode: strict
ipv6: false
keep-alive-interval: 30
keep-alive-idle: 600

tun:
  enable: false
  stack: mixed
  auto-route: true
  strict-route: true
  auto-detect-interface: true
  dns-hijack: ["any:53", "tcp://any:53"]
  mtu: 1500

# DNS 配置
dns:
  enable: true
  listen: "127.0.0.1:5335"
  ipv6: false
  cache-algorithm: arc
  prefer-h3: false
  use-hosts: true
  use-system-hosts: false
  enhanced-mode: fake-ip
  fake-ip-range: 198.18.0.1/16
  respect-rules: false
  default-nameserver:
    - "https://223.5.5.5/dns-query"
    - "https://1.12.12.12/dns-query"
  nameserver: &encrypted_dns
    - "https://223.5.5.5/dns-query#DIRECT"
    - "https://1.12.12.12/dns-query#DIRECT"
  proxy-server-nameserver: *encrypted_dns
  direct-nameserver: *encrypted_dns
  direct-nameserver-follow-policy: false
  ${DEFAULT_DNS_POLICY_COMMENT}
  nameserver-policy:
    # 规则集首次下载时，资源域名可以独立于代理解析。
    "raw.githubusercontent.com": *encrypted_dns
    "rule-set:google-gemini,openai,anthropic,category-ai-chat-!cn,youtube,google": &overseas_dns ["https://1.1.1.1/dns-query#Proxy","https://8.8.8.8/dns-query#Proxy"]
    "rule-set:private,geolocation-cn": *encrypted_dns
    "rule-set:geolocation-!cn": *overseas_dns
    "rule-set:cn": *encrypted_dns
  fake-ip-filter:
    - "*.lan"
    - "stun.*.*.*"
    - "stun.*.*"
    - "time.windows.com"
    - "time.nist.gov"
    - "time.apple.com"
    - "time.asia.apple.com"
    - "*.ntp.org.cn"
    - "*.openwrt.pool.ntp.org"
    - "time1.cloud.tencent.com"
    - "time.ustc.edu.cn"
    - "pool.ntp.org"
    - "ntp.ubuntu.com"
    - "ntp.aliyun.com"
    - "ntp1.aliyun.com"
    - "ntp2.aliyun.com"
    - "ntp3.aliyun.com"
    - "ntp4.aliyun.com"
    - "ntp5.aliyun.com"
    - "ntp6.aliyun.com"
    - "ntp7.aliyun.com"
    - "time1.aliyun.com"
    - "time2.aliyun.com"
    - "time3.aliyun.com"
    - "time4.aliyun.com"
    - "time5.aliyun.com"
    - "time6.aliyun.com"
    - "time7.aliyun.com"
    - "*.time.edu.cn"
    - "time1.apple.com"
    - "time2.apple.com"
    - "time3.apple.com"
    - "time4.apple.com"
    - "time5.apple.com"
    - "time6.apple.com"
    - "time7.apple.com"
    - "time1.google.com"
    - "time2.google.com"
    - "time3.google.com"
    - "time4.google.com"
    - "music.163.com"
    - "*.music.163.com"
    - "*.126.net"
    - "musicapi.taihe.com"
    - "music.taihe.com"
    - "songsearch.kugou.com"
    - "trackercdn.kugou.com"
    - "*.kuwo.cn"
    - "api-jooxtt.sanook.com"
    - "api.joox.com"
    - "joox.com"
    - "y.qq.com"
    - "*.y.qq.com"
    - "streamoc.music.tc.qq.com"
    - "mobileoc.music.tc.qq.com"
    - "isure.stream.qqmusic.qq.com"
    - "dl.stream.qqmusic.qq.com"
    - "aqqmusic.tc.qq.com"
    - "amobile.music.tc.qq.com"
    - "*.xiami.com"
    - "*.music.migu.cn"
    - "music.migu.cn"
    - "*.msftconnecttest.com"
    - "*.msftncsi.com"
    - "localhost.ptlogin2.qq.com"
    - "*.*.*.srv.nintendo.net"
    - "*.*.stun.playstation.net"
    - "xbox.*.*.microsoft.com"
    - "*.ipv6.microsoft.com"
    - "*.*.xboxlive.com"
    - "speedtest.cros.wr.pvp.net"

# 配置文件管理
profile:
  store-selected: true
  store-fake-ip: true
# 域名/流量嗅探
sniffer:
  enable: true
  parse-pure-ip: true
  sniff:
    TLS:
      ports: [443, 8443]
    HTTP:
      ports: [80, 8080-8880]
      override-destination: true
    QUIC:
      ports: [443, 8443]`;

export const DEFAULT_BASE_CONFIG = loadMihomoYaml(DEFAULT_BASE_CONFIG_YAML) as ClashConfig & {
  "mixed-port": number;
  "allow-lan": boolean;
  dns: DNSConfig;
};
