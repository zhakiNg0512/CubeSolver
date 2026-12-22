import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
export function androidBack(back: () => boolean) {
  if (Capacitor.getPlatform() !== "android") return;
  void App.addListener("backButton", () => {
    const top = document.querySelector<HTMLDialogElement>("dialog[open]");
    if (top) {
      top.close();
      return;
    }
    if (!back()) void App.minimizeApp();
  });
}
