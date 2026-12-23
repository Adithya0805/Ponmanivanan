import { fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { VisualBoardsScreen } from "../VisualBoardsScreen";
import type { Client } from "@/lib/types";

beforeAll(() => {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

const mockClients: Client[] = [
  {
    id: "v1",
    owner: "u1",
    name: "Priya Mani",
    loan_type: "Property",
    amount: 350000,
    mobile: "9876543210",
    alt_contact: null,
    place: "Thanjavur",
    status: "Disbursed",
    status_changed_at: new Date().toISOString(),
    next_follow_up: null,
    notes: null,
    created_at: new Date().toISOString(),
  },
];

describe("VisualBoardsScreen", () => {
  it("renders loading, error, and empty states", () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <VisualBoardsScreen
        clients={[]}
        loading={true}
        error={null}
        onRetry={onRetry}
        onSignOut={vi.fn()}
        onSelectFilter={vi.fn()}
        onGoToClients={vi.fn()}
      />,
    );
    expect(screen.getByLabelText("Loading visual boards")).toBeInTheDocument();

    rerender(
      <VisualBoardsScreen
        clients={[]}
        loading={false}
        error="Failed"
        onRetry={onRetry}
        onSignOut={vi.fn()}
        onSelectFilter={vi.fn()}
        onGoToClients={vi.fn()}
      />,
    );
    expect(screen.getByText("Could not load visual boards")).toBeInTheDocument();

    rerender(
      <VisualBoardsScreen
        clients={[]}
        loading={false}
        error={null}
        onRetry={onRetry}
        onSignOut={vi.fn()}
        onSelectFilter={vi.fn()}
        onGoToClients={vi.fn()}
      />,
    );
    expect(screen.getByText("No data to chart yet")).toBeInTheDocument();
  });

  it("renders all 4 charts and filters clients when tapping a segment", () => {
    const onSelectFilter = vi.fn();
    render(
      <VisualBoardsScreen
        clients={mockClients}
        loading={false}
        error={null}
        onRetry={vi.fn()}
        onSignOut={vi.fn()}
        onSelectFilter={onSelectFilter}
        onGoToClients={vi.fn()}
      />,
    );

    expect(screen.getByText("Amount by loan type")).toBeInTheDocument();
    expect(screen.getByText("Clients by status")).toBeInTheDocument();
    expect(
      screen.getByText("Monthly disbursed (last 6 months)"),
    ).toBeInTheDocument();
    expect(screen.getByText("Top places")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Property loan: ₹3,50,000/i }),
    );
    expect(onSelectFilter).toHaveBeenCalledWith({
      loanType: "Property",
      label: "Property loans",
    });

    fireEvent.click(screen.getByRole("button", { name: /Thanjavur \(1\)/i }));
    expect(onSelectFilter).toHaveBeenCalledWith({
      place: "Thanjavur",
      label: "Place: Thanjavur",
    });
  });
});
