import { chromium } from "playwright";
import { app } from "electron";
import { join } from "path";

export async function launchAccount(account, proxy) {
  const userDataDir = join(
    app.getPath("userData"),
    "profiles",
    account.profile_name || `profile_${account.id}`,
  );

  const launchOptions = {
    headless: false,
    args: [
      "--disable-blink-features=AutomationControlled",
      "--no-sandbox",
      "--disable-setuid-sandbox",
    ],
  };

  if (proxy) {
    launchOptions.proxy = {
      server: `${proxy.type}://${proxy.host}:${proxy.port}`,
    };
    if (proxy.username && proxy.password) {
      launchOptions.proxy.username = proxy.username;
      launchOptions.proxy.password = proxy.password;
    }
  }

  const browserContext = await chromium.launchPersistentContext(userDataDir, {
    ...launchOptions,
    viewport: { width: 1280, height: 720 },
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  });

  const page = await browserContext.newPage();

  await page.addInitScript(() => {
    Object.defineProperty(navigator, "webdriver", { get: () => undefined });
  });

  await page.goto("https://accounts.google.com/ServiceLogin?service=mail");

  return browserContext;
}
