import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CondoOperationsSuite from "./CondoOperationsSuite";

// Cobros con datos como los que manda properties-back: estados `partial` y
// `waived`, y SIN `reverseCondoChargePayment` (el backend no puede revertir pagos).
const mocks = vi.hoisted(() => ({ showToast: vi.fn(), data: null }));
vi.mock("@/context/AppContext", () => ({ useAppContext: () => ({ showToast: mocks.showToast }) }));
vi.mock("@/pages/Ecosystem/EcoLayout", () => ({ default: ({ children }) => <div>{children}</div> }));
vi.mock("../../data/PropertiesDataContext", () => ({ usePropertiesData: () => mocks.data }));

const today = new Date().toISOString().slice(0, 10);
const past = "2020-01-10";
const charge = (id, concept, status, extra = {}) => ({ id, communityId: "c1", unitId: "u1", personId: "p1", concept, amount: 1500, paidAmount: 0, dueDate: today, status, ...extra });

function liveData(overrides = {}) {
  return {
    communities: [{ id: "c1", name: "Condominio WB", propertyId: "root" }],
    units: [{ id: "u1", identifier: "A-101", propertyId: "root", status: "rented" }],
    condoCharges: [
      charge("pend", "Cuota pendiente", "pending"),
      charge("paid", "Cuota pagada", "paid", { paidAmount: 1500 }),
      charge("part", "Cuota con abono", "partial", { paidAmount: 500, dueDate: past }),
      charge("waiv", "Cuota condonada", "waived"),
    ],
    announcements: [], amenities: [], reservations: [], votes: [], quotaPlans: [], utilityServices: [],
    rentalLeases: [], rentalPayments: [], rentalTenants: [],
    markCondoChargePaid: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

const renderSuite = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter initialEntries={["/properties/comunidades/operacion?module=charges&community=c1"]}><CondoOperationsSuite /></MemoryRouter>
  </QueryClientProvider>,
);
const rowOf = (concept) => screen.getByText(concept).closest("tr");

describe("Cobros con datos reales", () => {
  beforeEach(() => { window.localStorage.clear(); mocks.showToast.mockReset(); });

  it("does not offer to undo a payment the backend cannot reverse", () => {
    mocks.data = liveData();
    renderSuite();
    expect(within(rowOf("Cuota pagada")).queryByRole("button", { name: /Cancelar registro/ })).not.toBeInTheDocument();
  });

  it("labels partial and waived charges and never lets you pay a waived one", () => {
    mocks.data = liveData();
    renderSuite();
    expect(within(rowOf("Cuota con abono")).getByText(/Abonado/)).toBeInTheDocument();
    expect(within(rowOf("Cuota condonada")).getByText("Condonado")).toBeInTheDocument();
    expect(within(rowOf("Cuota condonada")).queryByRole("button", { name: /Registrar pago/ })).not.toBeInTheDocument();
  });

  it("counts an overdue partial charge under Vencidos", () => {
    mocks.data = liveData();
    renderSuite();
    fireEvent.click(screen.getByRole("button", { name: /^Vencidos/ }));
    expect(screen.getByText("Cuota con abono")).toBeInTheDocument();
    expect(screen.queryByText("Cuota pendiente")).not.toBeInTheDocument();
  });

  it("asks before registering a payment and only then calls the backend", async () => {
    mocks.data = liveData();
    renderSuite();
    fireEvent.click(within(rowOf("Cuota pendiente")).getByRole("button", { name: /Registrar pago/ }));
    expect(mocks.data.markCondoChargePaid).not.toHaveBeenCalled();
    const dialog = screen.getByRole("dialog", { name: /Registrar pago/ });
    fireEvent.click(within(dialog).getByRole("button", { name: "Registrar pago" }));
    await waitFor(() => expect(mocks.data.markCondoChargePaid).toHaveBeenCalledWith("pend"));
    expect(mocks.showToast).toHaveBeenCalledWith("Pago registrado", "success");
  });

  it("tells the admin when the backend rejects the payment instead of failing silently", async () => {
    const rejection = Object.assign(new Error("Request failed with status code 403"), { response: { status: 403, data: { error: { message: "No tienes permiso para realizar esta acción" } } } });
    mocks.data = liveData({ markCondoChargePaid: vi.fn().mockRejectedValue(rejection) });
    renderSuite();
    fireEvent.click(within(rowOf("Cuota pendiente")).getByRole("button", { name: /Registrar pago/ }));
    fireEvent.click(within(screen.getByRole("dialog", { name: /Registrar pago/ })).getByRole("button", { name: "Registrar pago" }));
    await waitFor(() => expect(mocks.showToast).toHaveBeenCalledWith("No tienes permiso para realizar esta acción", "warning"));
  });
});
