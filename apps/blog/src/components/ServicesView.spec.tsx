import { afterEach, describe, expect, test } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { UIFoundation } from "@ilovecode33/ui";
import { DICTIONARIES } from "../i18n";
import { ServicesView } from "./ServicesView";

afterEach(cleanup);

describe("ServicesView", () => {
  test("lists hosted services with titles and summaries", () => {
    render(
      <MemoryRouter>
        <UIFoundation dictionaries={DICTIONARIES}>
          <ServicesView />
        </UIFoundation>
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Services" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /My OKRs/i })).toBeInTheDocument();
  });
});
