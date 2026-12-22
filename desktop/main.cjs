const { app, BrowserWindow, session, Menu } = require("electron");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const file = path.join(__dirname, "../dist/index.html");
app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  const win = new BrowserWindow({
    width: 1180,
    height: 920,
    minWidth: 390,
    minHeight: 540,
    backgroundColor: "#f4f7fc",
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (e) => e.preventDefault());
  const local = (wc) =>
    wc === win.webContents && wc.getURL() === pathToFileURL(file).href;
  session.defaultSession.setPermissionCheckHandler(
    (wc, p, _, d) => local(wc) && p === "media" && d.mediaType === "video",
  );
  session.defaultSession.setPermissionRequestHandler((wc, p, cb, d) =>
    cb(
      local(wc) &&
        p === "media" &&
        d.mediaTypes?.length === 1 &&
        d.mediaTypes[0] === "video",
    ),
  );
  win.loadFile(file);
});
app.on("window-all-closed", () => app.quit());
