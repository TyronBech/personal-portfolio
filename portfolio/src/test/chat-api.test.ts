import type { VercelRequest, VercelResponse } from "@vercel/node";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import handler from "../../api/chat";

vi.mock("@sanity/client", () => ({
  createClient: () => ({
    fetch: async () => ({
      profile: null,
      projects: [],
      experience: [],
      chatbot: { systemInstruction: "Answer questions about the portfolio." },
    }),
  }),
}));

function sendChat() {
  const response = {
    setHeader: vi.fn(),
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };
  const request = {
    method: "POST",
    body: {
      message: "What are your skills?",
      history: [
        { role: "user", parts: [{ text: "Hello" }] },
        { role: "model", parts: [{ text: "Welcome" }] },
      ],
    },
  } as VercelRequest;

  return {
    response,
    pending: handler(request, response as unknown as VercelResponse),
  };
}

function providerError(status: number) {
  return Response.json({ error: { message: "Mock upstream error" } }, { status });
}

describe("POST /api/chat", () => {
  beforeEach(() => {
    vi.stubEnv("GEMINI_API_KEY", "test-placeholder");
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("answers the original message when Gemini recovers from a temporary 503", async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(providerError(503))
      .mockResolvedValueOnce(Response.json({
        candidates: [{
          finishReason: "STOP",
          content: { role: "model", parts: [{ text: "TypeScript and React." }] },
        }],
      }));
    vi.stubGlobal("fetch", fetch);

    const { pending, response } = sendChat();
    await pending;

    expect(response.status).toHaveBeenCalledWith(200);
    expect(response.json).toHaveBeenCalledWith({ response: "TypeScript and React." });
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[1][1].body).toBe(fetch.mock.calls[0][1].body);
  });

  it("stops after one retry when Gemini stays unavailable", async () => {
    const fetch = vi.fn(async () => providerError(503));
    vi.stubGlobal("fetch", fetch);

    const { pending, response } = sendChat();
    await pending;

    expect(response.status).toHaveBeenCalledWith(503);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("returns a safe 429 without retrying a Gemini quota failure", async () => {
    const fetch = vi.fn(async () => providerError(429));
    vi.stubGlobal("fetch", fetch);

    const { pending, response } = sendChat();
    await pending;

    expect(response.status).toHaveBeenCalledWith(429);
    expect(response.json).toHaveBeenCalledWith({ error: expect.stringMatching(/quota/i) });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("ends a stalled Gemini request with a timeout response", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", (_url: string, { signal }: RequestInit) =>
      new Promise((_resolve, reject) => {
        signal?.addEventListener("abort", () => reject(signal.reason), { once: true });
      }),
    );

    const { pending, response } = sendChat();
    await vi.advanceTimersByTimeAsync(30_000);

    expect(response.status).toHaveBeenCalledWith(504);
    await pending;
  });
});
