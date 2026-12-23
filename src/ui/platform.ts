import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
export function androidBack(back: () => boolean) {
  if (Capacitor.getPlatform() !== "android") return;
  void App.addListener("backButton", () => {
    const top = Array.from(
      document.querySelectorAll<HTMLDialogElement>("dialog[open]"),
    ).at(-1);
    if (top) {
      top.close();
      return;
    }
    if (!back()) void App.minimizeApp();
  });
}
