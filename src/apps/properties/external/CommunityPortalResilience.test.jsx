import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CommunityPortal from "./CommunityPortal";
import { ServiceLogin } from "./ServiceAccessPages";

const api = vi.hoisted(() => ({}));
vi.mock("@/services/propertiesPortalService", () => ({ default: api }));

const httpError = (status, code, message) => Object.assign(new Error(`Request failed with status code ${status}`), { response: { status, data: { error: { code, message } } } });

function resetApi() {
  Object.assign(api, {
    hasSession: vi.fn(() => true),
    logout: vi.fn(),
    identity: vi.fn().mockResolvedValue({ email: "r1@example.com", organization_id: "org" }),
    me: vi.fn().mockResolvedValue({ persona_id: "p1", organization_id: "org", nombre: "Residente Uno" }),
    units: vi.fn().mockResolvedValue([{ id: "u1", label: "A-101" }]),
    relations: vi.fn().mockResolvedValue([]),
    statement: vi.fn().mockResolvedValue({ total_due: "0", open_charges: [], charges: [] }),
    announcements: vi.fn().mockResolvedValue([]),
    votes: vi.fn().mockResolvedValue([]),
    packages: vi.fn().mockResolvedValue([]),
    tickets: vi.fn().mockResolvedValue([]),
  });
}

const renderPortal = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter initialEntries={["/portal-comunidad"]}>
      <Routes>
        <Route path="/portal-comunidad" element={<CommunityPortal />} />
        <Route path="/portal/acceso" element={<ServiceLogin />} />
      </Routes>
    </MemoryRouter>
  </QueryClientProvider>,
);

describe("portal del residente · fallas parciales y sesión cortada", () => {
  beforeEach(() => { window.localStorage.clear(); resetApi(); });

  it("keeps the portal open when only the packages section fails", async () => {
    api.packages.mockRejectedValue(httpError(500, "OT-SYS-9000", "Error interno"));
    renderPortal();
    expect(await screen.findByText(/No pudimos cargar paquetes/)).toBeInTheDocument();
    expect(screen.queryByText("No pudimos abrir el portal")).not.toBeInTheDocument();
  });

  it("still blocks the portal when the statement cannot load", async () => {
    api.statement.mockRejectedValue(httpError(500, "OT-SYS-9000", "Error interno"));
    renderPortal();
    expect(await screen.findByText("No pudimos abrir el portal")).toBeInTheDocument();
  });

  it("explains why the resident was sent back to the login when access was deactivated", async () => {
    api.me.mockRejectedValue(httpError(401, "OT-PORTAL-2004", "Esta cuenta de portal ya no está activa"));
    renderPortal();
    expect(await screen.findByText(/Tu acceso al portal fue desactivado/)).toBeInTheDocument();
    expect(api.logout).toHaveBeenCalled();
  });
});
