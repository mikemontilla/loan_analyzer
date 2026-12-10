import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { figure } from "@/test/figures";
import { CASE_1, fillLoan, startSimulation } from "@/test/simulatorHelpers";

const UPDATING = "Actualizando resultados…";

describe("Results update", () => {
  it("REQ-029: results wait for a pause in typing and say they are updating meanwhile", async () => {
    const user = await startSimulation();
    await fillLoan(user, CASE_1);
    await waitFor(() => expect(screen.queryByText(UPDATING)).not.toBeInTheDocument());
    expect(await figure("Total de intereses")).toBe("$ 184.169.079");

    const term = screen.getByLabelText("Plazo (meses)");
    await user.clear(term);
    await user.type(term, "120");
    expect(screen.getByText(UPDATING)).toBeInTheDocument();
    expect(await figure("Total de intereses")).toBe("$ 184.169.079");

    await waitFor(() => expect(screen.queryByText(UPDATING)).not.toBeInTheDocument());
    expect(await figure("Total de intereses")).not.toBe("$ 184.169.079");
  });
});
