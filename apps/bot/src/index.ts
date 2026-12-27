import { checkBrowser } from "./browser/check";

const controller = new AbortController();
const interrupt = () => controller.abort();
process.on("SIGINT", interrupt);

try {
    const version = await checkBrowser(controller.signal);
    controller.signal.throwIfAborted();
    console.log(`Chromium ${version} opened the local page, verified its title and closed.`);
} catch (error) {
    if (controller.signal.aborted) {
        console.error("Browser check interrupted.");
        process.exitCode = 130;
    } else {
        console.error(error instanceof Error ? error.message : "Browser check failed.");
        process.exitCode = 1;
    }
} finally {
    process.off("SIGINT", interrupt);
}
