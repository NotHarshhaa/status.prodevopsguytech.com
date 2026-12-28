import axios from "axios";
import { publicOnlyAgent, validateWebhookUrl } from "../../lib/utils/webhook";

// No redirects or proxies: either could bypass the public-address check
const REQUEST_OPTIONS = {
  timeout: 7000,
  maxRedirects: 0,
  proxy: false,
  httpsAgent: publicOnlyAgent,
};

/**
 * Test Webhook API Endpoint
 *
 * Dispatches an instant test alert to verify Discord, Slack, or Custom Webhooks.
 */
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { type, webhookUrl } = req.body || {};

  const invalid = validateWebhookUrl(type, webhookUrl);
  if (invalid) {
    return res.status(400).json({ error: invalid });
  }

  try {
    if (type === "discord") {
      await axios.post(
        webhookUrl,
        {
          username: "ProDevOpsGuy Status",
          avatar_url: "https://status.prodevopsguytech.com/favicon.ico",
          embeds: [
            {
              title: "🟢 Status Notification Test",
              description:
                "This is a test notification from the **ProDevOpsGuy Tech Status Dashboard**. Your Discord webhook is configured and operational!",
              color: 0x00d4aa,
              timestamp: new Date().toISOString(),
              footer: {
                text: "ProDevOpsGuy Tech Status Bot",
              },
            },
          ],
        },
        REQUEST_OPTIONS
      );
    } else if (type === "slack") {
      await axios.post(
        webhookUrl,
        {
          text: "🟢 *ProDevOpsGuy Status Alert Test*\nYour Slack incoming webhook is active and connected to live status notifications.",
        },
        REQUEST_OPTIONS
      );
    } else {
      // Custom webhook
      await axios.post(
        webhookUrl,
        {
          event: "test_notification",
          timestamp: new Date().toISOString(),
          source: "status.prodevopsguytech.com",
          message: "ProDevOpsGuy webhook test signal verified.",
        },
        REQUEST_OPTIONS
      );
    }

    return res.status(200).json({
      success: true,
      message: `Test notification successfully sent to ${type || "webhook"}!`,
    });
  } catch (err) {
    console.error("Test webhook failed:", err.message);
    // Report only the status code: the target's response body is not ours to relay
    const detail = err.response
      ? `the endpoint returned HTTP ${err.response.status}`
      : "could not reach the endpoint";
    return res.status(400).json({ error: `Webhook delivery failed: ${detail}` });
  }
}
