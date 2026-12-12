// @vitest-environment happy-dom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../i18n/I18nContext";
import { createAdminApiKey, listAdminApiKeys, revokeAdminApiKey, type ApiKeySummary } from "./api";
import { ApiKeysCard } from "./ApiKeysCard";

vi.mock("./api", () => ({
  listAdminApiKeys: vi.fn(),
  createAdminApiKey: vi.fn(),
  revokeAdminApiKey: vi.fn(),
}));

const listMock = vi.mocked(listAdminApiKeys);
const createMock = vi.mocked(createAdminApiKey);
const revokeMock = vi.mocked(revokeAdminApiKey);

function summary(overrides: Partial<ApiKeySummary> = {}): ApiKeySummary {
  return {
    id: "key1",
    label: "Laptop agent",
    scope: "manage",
    createdAt: "2026-12-12T00:00:00.000Z",
    expiresAt: "2026-12-19T00:00:00.000Z",
    lastUsedAt: null,
    revokedAt: null,
    ...overrides,
  };
}

beforeEach(() => {
  localStorage.setItem("gallery.locale", "en");
  vi.clearAllMocks();
  listMock.mockResolvedValue([]);
});

describe("ApiKeysCard", () => {
  it("shows the empty state when no keys exist", async () => {
    render(
      <I18nProvider>
        <ApiKeysCard />
      </I18nProvider>,
    );
    expect(await screen.findByText("No temporary keys yet.")).toBeTruthy();
  });

  it("lists existing keys with a revoke action", async () => {
    listMock.mockResolvedValue([summary()]);
    render(
      <I18nProvider>
        <ApiKeysCard />
      </I18nProvider>,
    );
    expect(await screen.findByText("Laptop agent")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Revoke" }));
    await waitFor(() => expect(revokeMock).toHaveBeenCalledWith("key1"));
  });

  it("creates a key and shows the raw token exactly once in the created banner", async () => {
    createMock.mockResolvedValue({ ...summary({ label: "agent" }), token: "cgk_testtoken123" });
    const { container } = render(
      <I18nProvider>
        <ApiKeysCard />
      </I18nProvider>,
    );
    await screen.findByText("No temporary keys yet.");

    fireEvent.change(screen.getByPlaceholderText(/AI agent/), {
      target: { value: "agent" },
    });
    fireEvent.submit(container.querySelector("form") as HTMLFormElement);

    expect(await screen.findByText("cgk_testtoken123")).toBeTruthy();
    expect(createMock).toHaveBeenCalledWith({
      label: "agent",
      scope: "upload",
      expiresInHours: 168,
    });
  });
});
