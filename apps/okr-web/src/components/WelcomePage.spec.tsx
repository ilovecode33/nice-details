import { describe, expect, mock, test } from "bun:test";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { UIFoundation } from "@ilovecode33/ui";
import { DICTIONARIES } from "../i18n";
import { WelcomePage } from "./WelcomePage";

function renderWelcome(onAccept = mock(() => undefined)) {
  render(
    <UIFoundation dictionaries={DICTIONARIES}>
      <WelcomePage onAccept={onAccept} />
    </UIFoundation>,
  );
  return onAccept;
}

describe("WelcomePage", () => {
  test("introduces the app and embeds the privacy policy", async () => {
    renderWelcome();
    expect(screen.getByRole("heading", { level: 1, name: "Welcome to My OKRs" })).toBeTruthy();
    expect(screen.getByText(/No account — your OKRs live in this browser\./)).toBeTruthy();
    // The policy is a lazy chunk, so it arrives after the first paint.
    await waitFor(() =>
      expect(screen.getByLabelText("Privacy Policy").getAttribute("aria-readonly")).toBe("true"),
    );
  });

  test("requires explicit consent before getting started", async () => {
    const onAccept = renderWelcome();
    const button = screen.getByRole("button", { name: "Get started" }) as HTMLButtonElement;

    expect(button.disabled).toBe(true);
    fireEvent.click(button);
    expect(onAccept).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole("checkbox", { name: "I have read and agree to the Privacy Policy." }),
    );
    expect(button.disabled).toBe(false);

    fireEvent.click(button);
    await waitFor(() => expect(onAccept).toHaveBeenCalledTimes(1));
  });

  test("consent can be withdrawn before submitting", () => {
    const onAccept = renderWelcome();
    const checkbox = screen.getByRole("checkbox", {
      name: "I have read and agree to the Privacy Policy.",
    });
    const button = screen.getByRole("button", { name: "Get started" }) as HTMLButtonElement;

    fireEvent.click(checkbox);
    expect(button.disabled).toBe(false);
    fireEvent.click(checkbox);
    expect(button.disabled).toBe(true);
    expect(onAccept).not.toHaveBeenCalled();
  });
});
