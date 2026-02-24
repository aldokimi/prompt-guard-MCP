import { getSettings } from "../shared/storage.js";
import { apiSanitize, apiScan, apiHealth } from "../shared/api.js";
import type { MessageRequest, MessageResponse } from "../shared/types.js";

chrome.runtime.onMessage.addListener(
  (message: MessageRequest, _sender, sendResponse: (resp: MessageResponse) => void) => {
    handleMessage(message)
      .then(sendResponse)
      .catch((err) => sendResponse({ ok: false, error: err.message ?? "Unknown error" }));

    // Return true to indicate we will call sendResponse asynchronously
    return true;
  },
);

async function handleMessage(message: MessageRequest): Promise<MessageResponse> {
  const settings = await getSettings();
  const { serverUrl } = settings;

  switch (message.action) {
    case "sanitize": {
      const data = await apiSanitize(serverUrl, message.text);
      return {
        ok: true,
        sanitized: data.sanitized,
        mappingId: data.mappingId,
        detectionsCount: data.detectionsCount ?? 0,
        detections: data.detections ?? [],
      };
    }

    case "scan": {
      const data = await apiScan(serverUrl, message.text);
      return {
        ok: true,
        sanitized: message.text,
        detectionsCount: data.totalDetections ?? 0,
        detections: data.detections ?? [],
      };
    }

    case "health": {
      const healthy = await apiHealth(serverUrl);
      return { ok: true, status: healthy ? "connected" : "disconnected" };
    }

    default:
      return { ok: false, error: `Unknown action: ${(message as any).action}` };
  }
}
