import { test, expect, vi } from "vitest";
import { androidBack } from "../src/ui/platform";
const api = vi.hoisted(() => ({ addListener: vi.fn(), minimizeApp: vi.fn() }));
vi.mock("@capacitor/core", () => ({
  Capacitor: { getPlatform: () => "android" },
}));
vi.mock("@capacitor/app", () => ({ App: api }));
test("安卓返回键先关闭对话框、再处理应用状态、最后进入后台", () => {
  const close = vi.fn();
  const querySelectorAll = vi
    .fn()
    .mockReturnValueOnce([{ close }])
    .mockReturnValue([]);
  vi.stubGlobal("document", { querySelectorAll });
  try {
    const handle = vi.fn().mockReturnValueOnce(true).mockReturnValue(false);
    androidBack(handle);
    const [event, back] = api.addListener.mock.calls[0];
    expect(event).toBe("backButton");
    back();
    expect(close).toHaveBeenCalledOnce();
    expect(handle).not.toHaveBeenCalled();
    back();
    expect(handle).toHaveBeenCalledOnce();
    expect(api.minimizeApp).not.toHaveBeenCalled();
    back();
    expect(api.minimizeApp).toHaveBeenCalledOnce();
  } finally {
    vi.unstubAllGlobals();
  }
});
