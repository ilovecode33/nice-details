import type { PostHogTransportOptions, TelemetryEvent, TelemetryTransport } from "./types";

const DEFAULT_POSTHOG_HOST = "https://us.i.posthog.com";

function normalizeHost(host: string): string {
  return host.replace(/\/+$/, "");
}

function toPostHogPayload(event: TelemetryEvent): Record<string, unknown> {
  const properties: Record<string, unknown> = {
    distinct_id: event.distinctId,
    $lib: "@ilovecode33/telemetry",
    ...event.properties,
  };

  if (event.error) {
    properties.$exception_list = [
      {
        type: event.error.name,
        value: event.error.message,
        ...(event.error.stack
          ? {
              stacktrace: {
                type: "raw",
                frames: parseStackFrames(event.error.stack),
              },
            }
          : {}),
      },
    ];
    properties.$exception_type = event.error.name;
    properties.$exception_message = event.error.message;
  }

  return {
    event: event.event,
    timestamp: event.timestamp,
    properties,
  };
}

function parseStackFrames(stack: string): Array<{ raw: string }> {
  return stack
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, 30)
    .map((raw) => ({ raw }));
}

/**
 * Lightweight PostHog HTTP `/batch/` transport using native `fetch` (and
 * `navigator.sendBeacon` during page unload when available). Safely no-ops
 * when `apiKey` is empty so local dev and preview builds make zero requests.
 */
export function createPostHogTransport(options: PostHogTransportOptions = {}): TelemetryTransport {
  const apiKey = options.apiKey?.trim() ?? "";
  const host = normalizeHost(options.host?.trim() || DEFAULT_POSTHOG_HOST);
  const endpoint = `${host}/batch/`;

  return {
    name: "posthog",
    async send(events, sendOptions) {
      if (!apiKey || events.length === 0) return;

      const body = JSON.stringify({
        api_key: apiKey,
        batch: events.map(toPostHogPayload),
      });

      if (sendOptions?.useBeacon) {
        const beacon =
          options.sendBeaconImpl ??
          (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function"
            ? navigator.sendBeacon.bind(navigator)
            : undefined);
        if (beacon) {
          const blob =
            typeof Blob !== "undefined" ? new Blob([body], { type: "application/json" }) : body;
          if (beacon(endpoint, blob)) return;
        }
      }

      const fetchFn = options.fetchImpl ?? (typeof fetch === "function" ? fetch : undefined);
      if (!fetchFn) return;

      const response = await fetchFn(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body,
        keepalive: Boolean(sendOptions?.useBeacon),
      });
      if (!response.ok) {
        throw new Error(`PostHog transport failed with HTTP ${response.status}`);
      }
    },
  };
}
