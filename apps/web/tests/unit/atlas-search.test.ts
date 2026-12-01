import { describe, expect, it } from "vitest";
import {
  highlightParts,
  humanisePredicate,
  normaliseText,
  searchDocs,
  searchTerms,
  type SearchDoc,
} from "../../src/domain/atlas-search";
import { getAtlasService } from "../../src/application/atlas-service";

const docs: SearchDoc[] = [
  { kind: "system", id: "sys_akash", title: "Akash", context: "India", body: "Medium-range SAM by DRDO.", href: "/systems/akash" },
  { kind: "system", id: "sys_s400", title: "S-400 Triumf", context: "India", body: "Long-range system.", href: "/systems/s400-triumf" },
  { kind: "claim", id: "clm_1", title: "Program initiation: 1983", context: "Akash · development", body: "Lok Sabha reply.", href: "/systems/akash#claims-heading" },
  { kind: "source", id: "src_1", title: "Akash test report", context: "PIB · Tier 1", body: "Press release on the Akash test.", href: "/sources/src_1" },
  { kind: "glossary", id: "gls_sam", title: "Surface-to-air missile", context: "SAM", body: "सतह से हवा में मार करने वाली मिसाइल", href: "/glossary/gls_sam" },
];

describe("Slice F9: atlas search", () => {
  it("normalises case, accents and punctuation", () => {
    expect(normaliseText("Société S-400/Triumf")).toBe("societe s 400 triumf");
    expect(searchTerms("  the  S-400 ")).toEqual(["the", "400"]);
    expect(searchTerms("a")).toEqual(["a"]);
  });

  it("requires every word, matched at the start of a word", () => {
    expect(searchDocs(docs, "aka").total).toBe(3);
    expect(searchDocs(docs, "kas").total).toBe(0);
    expect(searchDocs(docs, "akash 1983").groups.map((g) => g.kind)).toEqual(["claim"]);
  });

  it("finds hyphenated designations with or without the hyphen", () => {
    expect(searchDocs(docs, "s400").groups[0]?.hits[0]?.id).toBe("sys_s400");
    expect(searchDocs(docs, "S-400").groups[0]?.hits[0]?.id).toBe("sys_s400");
  });

  it("ranks the system above passing mentions and groups by kind in a fixed order", () => {
    const r = searchDocs(docs, "Akash");
    expect(r.groups.map((g) => g.kind)).toEqual(["system", "claim", "source"]);
    expect(r.groups[0]?.hits[0]?.id).toBe("sys_akash");
  });

  it("searches Devanagari text", () => {
    expect(searchDocs(docs, "मिसाइल").groups[0]?.hits[0]?.id).toBe("gls_sam");
  });

  it("filters to one kind and caps each group", () => {
    expect(searchDocs(docs, "akash", { kind: "source" }).groups.map((g) => g.kind)).toEqual(["source"]);
    const capped = searchDocs(docs, "akash", { perKind: 1 });
    expect(capped.groups.every((g) => g.hits.length <= 1)).toBe(true);
    expect(capped.total).toBe(3);
  });

  it("highlights word-start matches only", () => {
    expect(highlightParts("Akash and Kashmir", ["kash"]).filter((p) => p.match)).toEqual([{ text: "Kash", match: true }]);
    expect(humanisePredicate("program_initiation_igm_dp")).toBe("Program initiation igm dp");
  });
});

describe("Slice F9: search over the seed", () => {
  const atlas = getAtlasService();

  it("indexes every kind of record", () => {
    const kinds = new Set(atlas.listSearchDocuments().map((d) => d.kind));
    expect([...kinds].sort()).toEqual(["claim", "glossary", "media", "missile", "source", "system", "timeline"]);
  });

  it("puts the Akash dossier first for 'akash' and finds its missile types", () => {
    const r = atlas.searchAtlas("akash");
    expect(r.groups[0]?.kind).toBe("system");
    expect(r.groups[0]?.hits[0]?.href).toBe("/systems/akash");
    expect(r.groups.find((g) => g.kind === "missile")?.hits.map((h) => h.title)).toContain("Akash Mk-1");
  });

  it("links every hit to a page of the site", () => {
    for (const d of atlas.listSearchDocuments()) {
      expect(d.href, d.id).toMatch(/^\/(systems|sources|timeline|glossary|catalogue)(\/|#|$)/);
    }
  });
});
