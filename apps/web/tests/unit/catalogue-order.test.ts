import { describe, expect, it } from "vitest";
import { catalogueOrder } from "../../src/domain/catalogue-order";

describe("catalogueOrder", () => {
  it("lists India's systems before comparators and keeps each group's own order", () => {
    const sys = (id: string, atlas_scope?: "india_focus" | "global_comparator") => ({ id, atlas_scope });
    const input = [sys("a", "global_comparator"), sys("b", "india_focus"), sys("c"), sys("d", "global_comparator"), sys("e", "india_focus")];
    expect(catalogueOrder(input).map((s) => s.id)).toEqual(["b", "c", "e", "a", "d"]);
    expect(input[0]?.id).toBe("a");
  });
});
