import { expect, it } from "vitest";
import { mascarador } from "../../src/lib/relatorios/ocultar";

it("troca nomes conhecidos sem atingir outras palavras", () => {
  const m = mascarador(["Ana Lima", "Ana", "C.A. Souza (ME)", null, "Jo"], "[x]");
  expect(m("ANA  LIMA e ana viram a Anatomia; C.A. Souza (ME) e João ficaram.")).toBe("[x] e [x] viram a Anatomia; [x] e João ficaram.");
  expect(mascarador([], "[x]")("Ana")).toBe("Ana");
});
