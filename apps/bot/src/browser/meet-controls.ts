import type { Page } from "playwright";

export function meetControls(page: Page) {
    const button = (name: RegExp) => page.getByRole("button", { name }).filter({ visible: true });
    const guest = page.getByRole("textbox", { name: /^(?:enter )?your name$/i });
    return {
        join: button(/^(?:ask to join|join now)$/i),
        guest: guest.or(button(/^continue as guest$/i)).filter({ visible: true }),
        dismiss: page
            .getByRole("dialog")
            .getByRole("button", { name: /^(?:got it|dismiss|not now)$/i })
            .filter({ visible: true }),
        invalid: page
            .getByText(/check your meeting code|invalid meeting code|meeting doesn.t exist/i)
            .filter({ visible: true })
    };
}
