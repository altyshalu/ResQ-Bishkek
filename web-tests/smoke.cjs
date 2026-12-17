const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const url = process.argv[2] || "http://127.0.0.1:8182/";
async function check(browser, width, ru) {
  const page = await browser.newPage({ viewport: { width, height: 830 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  page.on("request", (r) => {
    if (new URL(r.url()).origin !== new URL(url).origin) errors.push(r.url());
  });
  const click = (id) => page.locator("#" + id).click();
  const read = (id) => page.locator("#" + id).innerText();
  const fits = async () =>
    assert(
      await page.evaluate(
        () =>
          document.body.scrollWidth <= window.innerWidth &&
          ["tracking", "contacts", "safety"].every((k) => {
            const e = document.getElementById(k);
            return e.scrollWidth <= e.clientWidth + 1;
          }),
      ),
    );
  await page.clock.install();
  await page.goto(url, { timeout: 60000 });
  assert(await page.locator("#city img").evaluate((el) => el.naturalWidth > 0));
  await page.evaluate(() => document.fonts.ready);
  if (ru) await click("ru");
  await fits();
  await click("help");
  await click("ok");
  await click("edit");
  const choices = page.locator(".choice");
  await choices.nth(0).click();
  await choices.nth(1).click();
  assert(await page.locator("#save").isDisabled());
  await choices.nth(2).click();
  await click("save");
  await click("device");
  await click("cancel");
  await click("sos");
  await click("now");
  assert.match(await read("safety"), ru ? /Амина/ : /Amina/);
  await click("safe");
  await click("again");
  await click("plus");
  await click("minus");
  await click("center");
  const before = await read("address");
  await click("toggle");
  await page.clock.fastForward(1100);
  assert.notEqual(before, await read("address"));
  await fits();
  await click("sms");
  assert.match(await read("preview"), /maps.google.com/);
  await click("close");
  await click("toggle");
  await click("edit");
  await choices.nth(0).click();
  await click("save");
  await click("sms");
  assert.doesNotMatch(await read("preview"), ru ? /Айда/ : /Aida/);
  await click("close");
  await click("device");
  await page.clock.fastForward(3100);
  assert(await page.locator("#safe").isVisible());
  await click("safe");
  await click("again");
  await click("toggle");
  await page.clock.runFor(42000);
  assert.match(await read("tracking"), ru ? /завершён/ : /complete/);
  await click("reset");
  assert.equal(before, await read("address"));
  assert.deepEqual(errors, []);
  console.log("Passed", width, ru ? "RU" : "EN", url);
  await page.close();
}
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || undefined,
  });
  try {
    await check(browser, 1360, false);
    await check(browser, 390, true);
    await check(browser, 320, true);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
