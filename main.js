import { chromium } from "playwright";
import axios from "axios";
import "dotenv/config";
const browser = await chromium.launch({ headless: true });
let indexChanged = false;
let killed = false;
const sleepTimer = 3 * 60 * 1000;
const args = process.argv.slice(2);
if (!args.includes("--target") || (args.includes("--target") && args.length < 2)) {
    console.log("Target not indicated. Use --target [value] flag.");
    process.exit(1);
}
const target = args[1];
process.on("SIGINT", () => killed = true);
const login = async (page) => {
    await page.goto('https://wish.wis.ntu.edu.sg/pls/webexe/ldap_login.login?w_url=https://wish.wis.ntu.edu.sg/pls/webexe/aus_stars_planner.main');
    await page.locator('#UID').first().fill(process.env.UID);
    console.log(process.env.UID);
    await page.locator('input[type="submit"]').first().click();
    await page.locator('#PW').first().fill(process.env.PASSWORD);
    await page.locator('input[type="submit"]').first().click();
    await page.waitForLoadState('networkidle');
    return page;
};
const sleep = async (ms) => {
    const interval = 1 * 1000; // check every 1 second
    let remaining = ms;
    while (remaining > 0) {
        if (killed) {
            console.log("Detected interrupt signal, killing sleep");
            return;
        }
        const elapsed = ms - remaining;
        if (elapsed % (60 * 1000) < interval) {
            console.log(`Time: ${new Date().toLocaleTimeString()}, remaining: ${Math.ceil(remaining / 1000)}s`);
        }
        const waitTime = Math.min(interval, remaining);
        await new Promise(resolve => setTimeout(resolve, waitTime));
        remaining -= waitTime;
    }
    console.log('Sleep done. Running check...');
};
(async () => {
    let page = await browser.newPage();
    while (!indexChanged && !killed) {
        page = await login(page);
        const fontLocator = page.locator('table > tbody > tr > td > a > span > font:has-text("' + target + '")');
        if (await fontLocator.count() === 0) {
            console.error("Unable to find module: %s", target);
            break;
        }
        const select = fontLocator.locator('xpath=ancestor::td/following-sibling::td[1]').locator('select');
        const option = select.locator('option[selected]');
        const wantedIndex = await option.textContent();
        const [index, avail, _] = wantedIndex.split("/").map((val) => val.replace(/^\s+|\s+$/g, ""));
        const availableCount = parseInt(avail);
        console.log("Checking index: %d, current availability: %d", index, avail);
        if (availableCount > 0) {
            console.log("Available slot! Swapping index to target: " + index);
            const lastFont = page.locator('font:has-text("' + target + '")').nth(-1);
            const previousTd = lastFont.locator('xpath=ancestor::td/preceding-sibling::td[1]');
            await previousTd.locator('input[type="radio"]').check();
            const actionSelect = page.locator('select[name="opt"]');
            await actionSelect.selectOption("C");
            await page.locator('input[type="submit"][value="Go"]').click();
            await page.waitForLoadState('networkidle');
            const newSelect = page.locator('select[name="new_index_nmbr"]');
            await newSelect.selectOption(index);
            console.log("Selected new index: %s", await newSelect.inputValue());
            await page.locator('input[type="submit"][value="OK"]').click();
            await page.waitForLoadState('networkidle');
            await page.locator('input[type="submit"][value="Confirm to Change Index Number"]').click();
            indexChanged = true;
            const data = {
                "target": "CYaooo",
                "subject": "Index swap for " + target,
                "channel": "telegram",
                "body_type": "plain",
                "body": target + " index switched to " + index,
            };
            axios.post("http://localhost:11500/notify", data, {
                headers: {
                    'Content-Type': 'application/json'
                },
            });
        }
        else {
            console.log("No slot, sleeping for %d minutes", (sleepTimer / 1000) / 60);
        }
        if (!indexChanged)
            await sleep(sleepTimer);
    }
    await browser.close();
})();
