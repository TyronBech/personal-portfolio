import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ChatBot } from "./ChatBot";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("restores the draft and re-enables Send when the chat request times out", async () => {
  vi.useFakeTimers();
  HTMLElement.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal("fetch", (_url: string, { signal }: RequestInit) =>
    new Promise((_resolve, reject) => {
      signal?.addEventListener("abort", () => reject(signal.reason), { once: true });
    }),
  );

  render(<ChatBot />);
  fireEvent.click(screen.getByRole("button", { name: "Toggle AI assistant" }));
  const input = screen.getByRole("textbox");
  const send = screen.getByRole("button", { name: "Send message" });
  fireEvent.change(input, { target: { value: "What are your skills?" } });
  fireEvent.click(send);

  await act(() => vi.advanceTimersByTimeAsync(35_000));

  expect(input).toHaveValue("What are your skills?");
  expect(send).toBeEnabled();
  expect(screen.getByRole("alert")).toHaveTextContent(/took too long/i);
});
