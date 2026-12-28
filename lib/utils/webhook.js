import dns from "dns";
import https from "https";
import net from "net";

const PROVIDER_HOSTS = {
  discord: ["discord.com", "discordapp.com", "ptb.discord.com", "canary.discord.com"],
  slack: ["hooks.slack.com"],
};

// Loopback, private, link-local (cloud metadata), CGNAT and other reserved ranges
const blocked = new net.BlockList();
[
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24],
  ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3],
].forEach(([ip, bits]) => blocked.addSubnet(ip, bits, "ipv4"));
// Only global unicast IPv6 (2000::/3) is allowed, minus tunnels that embed IPv4
const publicV6 = new net.BlockList();
publicV6.addSubnet("2000::", 3, "ipv6");
const tunnelV6 = new net.BlockList();
tunnelV6.addSubnet("2002::", 16, "ipv6");
tunnelV6.addSubnet("2001::", 32, "ipv6");

export function isPublicAddress(ip) {
  const family = net.isIP(ip);
  if (family === 4) return !blocked.check(ip, "ipv4");
  if (family === 6) return publicV6.check(ip, "ipv6") && !tunnelV6.check(ip, "ipv6");
  return false;
}

/** Returns an error message, or null when the URL is acceptable */
export function validateWebhookUrl(type, webhookUrl) {
  let url;
  try {
    url = new URL(webhookUrl);
  } catch {
    return "Valid webhook URL is required";
  }
  if (url.protocol !== "https:") return "Webhook URL must use HTTPS";

  const hosts = PROVIDER_HOSTS[type];
  if (hosts && !hosts.includes(url.hostname)) {
    return `That is not a ${type} webhook URL`;
  }
  // Literal IPs skip DNS, so they never reach the lookup check below
  const literal = url.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(literal) && !isPublicAddress(literal)) {
    return "Webhook URL must point to a public address";
  }
  return null;
}

/** HTTPS agent that refuses to connect to hosts resolving to non-public addresses */
export const publicOnlyAgent = new https.Agent({
  lookup(hostname, options, callback) {
    dns.lookup(hostname, { ...options, all: true }, (err, addresses) => {
      if (err) return callback(err);
      if (!addresses.length || !addresses.every((a) => isPublicAddress(a.address))) {
        return callback(new Error("Webhook host is not a public address"));
      }
      if (options.all) return callback(null, addresses);
      return callback(null, addresses[0].address, addresses[0].family);
    });
  },
});
