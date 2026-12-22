import { test, expect, vi } from "vitest";
import { Client } from "../src/workers/client";
import { solved } from "../src/core/state";
vi.mock("../src/workers/solver.worker?worker&inline", () => ({
  default: class {
    terminate = vi.fn();
    postMessage = vi.fn();
  },
}));
test("超时终止线程，丢弃迟到的结果", () => {
  vi.useFakeTimers();
  vi.stubGlobal("window", globalThis);
  try {
    const finish = vi.fn(),
      client = new Client(() => {}, finish),
      old = client.worker;
    old.onmessage!(new MessageEvent("message", { data: { ready: true } }));
    client.run(solved(3));
    vi.advanceTimersByTime(4999);
    expect(finish).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(old.terminate).toHaveBeenCalled();
    expect(client.worker).not.toBe(old);
    expect(finish).toHaveBeenCalledWith(
      undefined,
      expect.stringContaining("5 秒"),
    );
    old.onmessage!(new MessageEvent("message", { data: { id: 1, path: [] } }));
    expect(finish).toHaveBeenCalledTimes(1);
  } finally {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  }
});
