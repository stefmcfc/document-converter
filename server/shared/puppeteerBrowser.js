// Shared Puppeteer browser lifecycle for both apps' PDF export (slideDeck and
// documentConverter exportService.js). One lazily-launched browser, closed after a minute of
// idle time between export calls — cheaper than relaunching Chromium per request, and shared
// across both apps rather than one instance each, since it's the same use case in both.
const puppeteer = require('puppeteer');

let browserPromise = null;
let idleTimer = null;

function getBrowser() {
  clearTimeout(idleTimer);
  if (!browserPromise) {
    browserPromise = puppeteer.launch({ headless: 'shell' }).catch((err) => {
      browserPromise = null;
      throw err;
    });
  }
  return browserPromise;
}

function scheduleIdleShutdown() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(async () => {
    if (!browserPromise) return;
    const pending = browserPromise;
    browserPromise = null;
    const browser = await pending.catch(() => null);
    if (browser) await browser.close();
  }, 60 * 1000);
  idleTimer.unref();
}

module.exports = { getBrowser, scheduleIdleShutdown };
