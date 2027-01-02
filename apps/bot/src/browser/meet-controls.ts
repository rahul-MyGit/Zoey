import type { Page } from "playwright";

export function meetControls(page: Page) {
    const button = (name: RegExp) => page.getByRole("button", { name }).filter({ visible: true });
    function media(device: "microphone" | "camera") {
        const toggle = (action: "on" | "off") =>
            button(new RegExp(`^turn ${action} (?:your )?${device}(?:$|\\s*\\()`, "i"));
        const active = toggle("off");
        const muted = toggle("on");
        return { device, active, muted, all: active.or(muted) };
    }

    const guest = page.getByRole("textbox", { name: /^(?:enter )?your name$/i });
    return {
        microphone: media("microphone"),
        camera: media("camera"),
        join: button(/^(?:ask to join|join now)$/i),
        lobby: page
            .getByText(
                /please wait until a (?:meeting )?host|asking to join|you.ll join .* lets you in|waiting for (?:a |the )?host/i
            )
            .filter({ visible: true }),
        leave: button(/^leave call(?:$|\s*\()/i),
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
