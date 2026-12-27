import { checkBrowser } from "./browser/check";

try {
    const version = await checkBrowser();
    console.log(`Chromium ${version} opened the local page, verified its title and closed.`);
} catch (error) {
    console.error(error instanceof Error ? error.message : "Browser check failed.");
    process.exitCode = 1;
}
