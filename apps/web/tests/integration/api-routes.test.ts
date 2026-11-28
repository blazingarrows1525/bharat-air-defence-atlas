import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { GET as getSystems } from "../../src/app/api/v1/systems/route";
import { GET as getSystemBySlug } from "../../src/app/api/v1/systems/[slug]/route";
import { POST as postAssistant } from "../../src/app/api/v1/assistant/query/route";
import { POST as postCorrection } from "../../src/app/api/v1/corrections/route";
import { GET as getExport } from "../../src/app/api/v1/exports/[dataset]/route";
import { GET as getMedia } from "../../src/app/api/v1/media/route";
import { GET as getLineage } from "../../src/app/api/v1/lineage/route";
import { GET as getIndustry } from "../../src/app/api/v1/industry/route";
import { GET as getOrganisationBySlug } from "../../src/app/api/v1/organisations/[slug]/route";
import { GET as getProcurement } from "../../src/app/api/v1/procurement/route";
import { GET as getConflicts } from "../../src/app/api/v1/conflicts/route";
import { GET as getConflictById } from "../../src/app/api/v1/conflicts/[conflictId]/route";
import { GET as getEvidenceCoverage } from "../../src/app/api/v1/evidence/coverage/route";
import { GET as getCountries } from "../../src/app/api/v1/countries/route";
import { GET as getCountryBySlug } from "../../src/app/api/v1/countries/[slug]/route";
import { GET as getResearchGaps } from "../../src/app/api/v1/research-gaps/route";
import { GET as getDatasets } from "../../src/app/api/v1/datasets/route";
import { GET as getDatasetById } from "../../src/app/api/v1/datasets/[releaseId]/route";
import { GET as getGlossary } from "../../src/app/api/v1/glossary/route";
import { GET as getGlossaryTerm } from "../../src/app/api/v1/glossary/[termId]/route";
import { GET as getMuseumTrails } from "../../src/app/api/v1/museum/trails/route";
import { GET as getMuseumTrailById } from "../../src/app/api/v1/museum/trails/[trailId]/route";
import { POST as postEditorialLogin } from "../../src/app/api/v1/editorial/login/route";
import { GET as getEditorialSession } from "../../src/app/api/v1/editorial/session/route";
import {
  GET as getQuarantine,
  POST as postQuarantine,
} from "../../src/app/api/v1/editorial/quarantine/route";
import { POST as postQuarantinePromote } from "../../src/app/api/v1/editorial/quarantine/[uploadId]/promote/route";
import { PATCH as patchEditorialGlossary } from "../../src/app/api/v1/editorial/glossary/[termId]/route";
import { GET as getResearchLab } from "../../src/app/api/v1/research-lab/route";
import { GET as getCompare } from "../../src/app/api/v1/compare/route";
import { EDITORIAL_SESSION_COOKIE, signEditorialSessionToken } from "../../src/infrastructure/security/rbac";

describe("Next.js Route Handler API Contracts", () => {
  it("GET /api/v1/systems returns paginated verified systems and rejects invalid service filter with 422", async () => {
    const okReq = new NextRequest("http://localhost:3000/api/v1/systems?q=Akash&service=svc_iaf");
    const okRes = await getSystems(okReq);
    expect(okRes.status).toBe(200);
    const okJson = await okRes.json();
    expect(okJson.data).toHaveLength(1);
    expect(okJson.pagination.totalItems).toBe(1);

    const badReq = new NextRequest("http://localhost:3000/api/v1/systems?service=invalid_service");
    const badRes = await getSystems(badReq);
    expect(badRes.status).toBe(422);
    const badJson = await badRes.json();
    expect(badJson.error.code).toBe("VALIDATION_ERROR");
  });

  it("GET /api/v1/systems/[slug] returns 200 for akash and 404 for unverified candidates", async () => {
    const okRes = await getSystemBySlug(new NextRequest("http://localhost:3000/api/v1/systems/akash"), {
      params: Promise.resolve({ slug: "akash" }),
    });
    expect(okRes.status).toBe(200);
    const okJson = await okRes.json();
    expect(okJson.system.system_id).toBe("sys_akash");
    expect(okJson.claims).toHaveLength(20);

    const notFound = await getSystemBySlug(new NextRequest("http://localhost:3000/api/v1/systems/2k12-kub"), {
      params: Promise.resolve({ slug: "2k12-kub" }),
    });
    expect(notFound.status).toBe(404);

    const pechoraRes = await getSystemBySlug(
      new NextRequest("http://localhost:3000/api/v1/systems/s125-pechora"),
      { params: Promise.resolve({ slug: "s125-pechora" }) }
    );
    expect(pechoraRes.status).toBe(200);
    const pechoraJson = await pechoraRes.json();
    expect(pechoraJson.system.system_id).toBe("sys_s125_pechora");
    expect(pechoraJson.claims).toHaveLength(6);
  });

  it("POST /api/v1/assistant/query enforces schema and returns cited answers", async () => {
    const badReq = new NextRequest("http://localhost:3000/api/v1/assistant/query", {
      method: "POST",
      body: JSON.stringify({ question: "hi" }),
      headers: { "content-type": "application/json" },
    });
    const badRes = await postAssistant(badReq);
    expect(badRes.status).toBe(422);

    const okReq = new NextRequest("http://localhost:3000/api/v1/assistant/query", {
      method: "POST",
      body: JSON.stringify({ question: "What is the length and weight of baseline Akash?" }),
      headers: { "content-type": "application/json" },
    });
    const okRes = await postAssistant(okReq);
    expect(okRes.status).toBe(200);
    const json = await okRes.json();
    expect(json.status).toBe("answered");
    expect(json.answer).toContain("5870 mm");
    expect(json.answer).toContain("710 kg");
  });

  it("POST /api/v1/corrections rejects javascript: URLs and queues valid corrections as pending", async () => {
    const xssReq = new NextRequest("http://localhost:3000/api/v1/corrections", {
      method: "POST",
      body: JSON.stringify({
        targetType: "claim",
        targetId: "clm_akash_009",
        description: "Testing unsafe URL validation handling.",
        suggestedSourceUrl: "javascript:alert(1)",
      }),
      headers: { "content-type": "application/json" },
    });
    const xssRes = await postCorrection(xssReq);
    expect(xssRes.status).toBe(422);

    const okReq = new NextRequest("http://localhost:3000/api/v1/corrections", {
      method: "POST",
      body: JSON.stringify({
        targetType: "claim",
        targetId: "clm_akash_009",
        description: "Please also inspect BDL annual report link for updated metadata.",
        suggestedSourceUrl: "https://bdl-india.in/akash",
      }),
      headers: { "content-type": "application/json" },
    });
    const okRes = await postCorrection(okReq);
    expect(okRes.status).toBe(201);
    const json = await okRes.json();
    expect(json.correction.status).toBe("pending");
  });

  it("GET /api/v1/exports/[dataset] serves versioned CSV and JSON exports", async () => {
    const res = await getExport(new NextRequest("http://localhost:3000/api/v1/exports/sources?format=csv"), {
      params: Promise.resolve({ dataset: "sources" }),
    });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/csv");
    const body = await res.text();
    expect(body).toContain("src_ddp_akash");

    const medExport = await getExport(new NextRequest("http://localhost:3000/api/v1/exports/media?format=csv"), {
      params: Promise.resolve({ dataset: "media" }),
    });
    expect(medExport.status).toBe(200);
    expect(await medExport.text()).toContain("med_vlsrsam_mod_2025_video");
  });

  it("GET /api/v1/media filters approved documentary media and validates query schemas", async () => {
    const okRes = await getMedia(
      new NextRequest("http://localhost:3000/api/v1/media?systemId=sys_vlsrsam")
    );
    expect(okRes.status).toBe(200);
    const json = await okRes.json();
    expect(json.media).toHaveLength(3);

    const badRes = await getMedia(
      new NextRequest("http://localhost:3000/api/v1/media?mediaType=invalid_kind")
    );
    expect(badRes.status).toBe(422);
    expect((await badRes.json()).error.code).toBe("VALIDATION_ERROR");
  });

  it("Slice 2 API endpoints serve Lineage, Industry, Organisations/[slug], Procurement, and Exports cleanly", async () => {
    const verifiedLinRes = await getLineage(new NextRequest("http://localhost:3000/api/v1/lineage"));
    expect(verifiedLinRes.status).toBe(200);
    const verifiedLinJson = await verifiedLinRes.json();
    expect(verifiedLinJson.edges).toHaveLength(18);

    const allLinRes = await getLineage(
      new NextRequest("http://localhost:3000/api/v1/lineage?includeDisputed=true")
    );
    expect(allLinRes.status).toBe(200);
    expect((await allLinRes.json()).edges).toHaveLength(19);

    const indRes = await getIndustry(
      new NextRequest("http://localhost:3000/api/v1/industry?status=mou_proposed_only")
    );
    expect(indRes.status).toBe(200);
    const indJson = await indRes.json();
    expect(indJson.relationships).toHaveLength(1);
    expect(indJson.relationships[0].relationship_id).toBe("orgrel_tetraedr_bdl_osa_talks");

    const orgOk = await getOrganisationBySlug(
      new NextRequest("http://localhost:3000/api/v1/organisations/bdl"),
      { params: Promise.resolve({ slug: "bdl" }) }
    );
    expect(orgOk.status).toBe(200);
    expect((await orgOk.json()).organisation.org_id).toBe("org_bdl");

    const orgNotFound = await getOrganisationBySlug(
      new NextRequest("http://localhost:3000/api/v1/organisations/unknown-org"),
      { params: Promise.resolve({ slug: "unknown-org" }) }
    );
    expect(orgNotFound.status).toBe(404);

    const procRes = await getProcurement(
      new NextRequest("http://localhost:3000/api/v1/procurement?systemId=sys_trishul")
    );
    expect(procRes.status).toBe(200);
    expect((await procRes.json()).milestones).toHaveLength(5);

    const linExp = await getExport(
      new NextRequest("http://localhost:3000/api/v1/exports/lineage?format=csv"),
      { params: Promise.resolve({ dataset: "lineage" }) }
    );
    expect(linExp.status).toBe(200);
    expect(await linExp.text()).toContain("lin_trishul_akash_igmdp");
  });

  it("Slice 3 API endpoints serve SourceConflicts, Conflict Detail, EvidenceCoverage & Exports cleanly", async () => {
    const cnfListRes = await getConflicts(new NextRequest("http://localhost:3000/api/v1/conflicts"));
    expect(cnfListRes.status).toBe(200);
    const cnfListJson = await cnfListRes.json();
    expect(cnfListJson.conflicts).toHaveLength(13);

    const cnfFilterRes = await getConflicts(
      new NextRequest("http://localhost:3000/api/v1/conflicts?subjectId=sys_trishul")
    );
    expect(cnfFilterRes.status).toBe(200);
    expect((await cnfFilterRes.json()).conflicts).toHaveLength(1);

    const cnfBadRes = await getConflicts(
      new NextRequest("http://localhost:3000/api/v1/conflicts?status=invalid_state")
    );
    expect(cnfBadRes.status).toBe(422);

    const cnfOk = await getConflictById(
      new NextRequest("http://localhost:3000/api/v1/conflicts/CNF-AKASH-01"),
      { params: Promise.resolve({ conflictId: "CNF-AKASH-01" }) }
    );
    expect(cnfOk.status).toBe(200);
    const cnfDetail = await cnfOk.json();
    expect(cnfDetail.conflict.conflict_id).toBe("CNF-AKASH-01");
    expect(cnfDetail.conflict.disposition_history.length).toBeGreaterThanOrEqual(2);

    const cnfNotFound = await getConflictById(
      new NextRequest("http://localhost:3000/api/v1/conflicts/CNF-UNKNOWN"),
      { params: Promise.resolve({ conflictId: "CNF-UNKNOWN" }) }
    );
    expect(cnfNotFound.status).toBe(404);

    const covRes = await getEvidenceCoverage(
      new NextRequest("http://localhost:3000/api/v1/evidence/coverage")
    );
    expect(covRes.status).toBe(200);
    const covJson = await covRes.json();
    expect(covJson.rubric.rubric_version).toBe("2026.11.v1");
    expect(covJson.snapshots).toHaveLength(19);

    const covBad = await getEvidenceCoverage(
      new NextRequest("http://localhost:3000/api/v1/evidence/coverage?band=invalid_band")
    );
    expect(covBad.status).toBe(422);

    const cnfExp = await getExport(
      new NextRequest("http://localhost:3000/api/v1/exports/conflicts?format=csv"),
      { params: Promise.resolve({ dataset: "conflicts" }) }
    );
    expect(cnfExp.status).toBe(200);
    expect(await cnfExp.text()).toContain("CNF-SEACAT-01");

    const covExp = await getExport(
      new NextRequest("http://localhost:3000/api/v1/exports/coverage?format=json"),
      { params: Promise.resolve({ dataset: "coverage" }) }
    );
    expect(covExp.status).toBe(200);
    expect(await covExp.text()).toContain("2026.11.v1");
  });

  it("Slice 4 API endpoints serve Countries, ResearchGaps Heatmaps, Dataset Checksums & JSONL exports", { timeout: 15000 }, async () => {
    const countriesRes = await getCountries(
      new NextRequest("http://localhost:3000/api/v1/countries")
    );
    expect(countriesRes.status).toBe(200);
    const countriesJson = await countriesRes.json();
    expect(countriesJson.countries).toHaveLength(8);
    expect(countriesJson.coverageUniverse.coverage_universe_id).toBe("universe_global_2026_11");

    const indRes = await getCountryBySlug(
      new NextRequest("http://localhost:3000/api/v1/countries/india"),
      { params: Promise.resolve({ slug: "india" }) }
    );
    expect(indRes.status).toBe(200);
    const indJson = await indRes.json();
    expect(indJson.country.country_id).toBe("country_ind");
    expect(indJson.verifiedSystems.length).toBeGreaterThanOrEqual(8);

    const usaRes = await getCountryBySlug(
      new NextRequest("http://localhost:3000/api/v1/countries/united-states"),
      { params: Promise.resolve({ slug: "united-states" }) }
    );
    expect(usaRes.status).toBe(200);
    expect((await usaRes.json()).verifiedSystems).toHaveLength(0);

    const countryMissing = await getCountryBySlug(
      new NextRequest("http://localhost:3000/api/v1/countries/unknown-land"),
      { params: Promise.resolve({ slug: "unknown-land" }) }
    );
    expect(countryMissing.status).toBe(404);

    const gapsRes = await getResearchGaps(
      new NextRequest("http://localhost:3000/api/v1/research-gaps")
    );
    expect(gapsRes.status).toBe(200);
    const gapsJson = await gapsRes.json();
    expect(gapsJson.gaps).toHaveLength(16);
    expect(gapsJson.countryByDecade.length).toBeGreaterThan(0);

    const gapsBad = await getResearchGaps(
      new NextRequest("http://localhost:3000/api/v1/research-gaps?priority=bad")
    );
    expect(gapsBad.status).toBe(422);

    const dsListRes = await getDatasets();
    expect(dsListRes.status).toBe(200);
    const dsListJson = await dsListRes.json();
    expect(dsListJson.releases).toHaveLength(7);

    const dsDetailRes = await getDatasetById(
      new NextRequest("http://localhost:3000/api/v1/datasets/rel_2026_11_v7_slice7"),
      { params: Promise.resolve({ releaseId: "rel_2026_11_v7_slice7" }) }
    );
    expect(dsDetailRes.status).toBe(200);
    const dsDetailJson = await dsDetailRes.json();
    expect(dsDetailJson.release.files).toHaveLength(36);

    const dsMissing = await getDatasetById(
      new NextRequest("http://localhost:3000/api/v1/datasets/rel_nonexistent"),
      { params: Promise.resolve({ releaseId: "rel_nonexistent" }) }
    );
    expect(dsMissing.status).toBe(404);

    const jsonlExp = await getExport(
      new NextRequest("http://localhost:3000/api/v1/exports/research_gaps?format=jsonl"),
      { params: Promise.resolve({ dataset: "research_gaps" }) }
    );
    expect(jsonlExp.status).toBe(200);
    expect(jsonlExp.headers.get("content-type")).toContain("application/x-ndjson");
    const jsonlBody = await jsonlExp.text();
    const lines = jsonlBody.trim().split("\n");
    expect(lines).toHaveLength(16);
    expect(JSON.parse(lines[0]!).gap_id).toMatch(/^GAP-/);
  });

  it("Slice 5 API endpoints serve EN/HI Glossary, Museum Trails & enforce fail-closed RBAC + Quarantine boundaries", async () => {
    const glsRes = await getGlossary(
      new NextRequest("http://localhost:3000/api/v1/glossary?q=satah%20se%20hawa&lang=hi")
    );
    expect(glsRes.status).toBe(200);
    const glsJson = await glsRes.json();
    expect(glsJson.terms.some((t: { term_id: string }) => t.term_id === "gls_sam")).toBe(true);

    // Unreviewed machine_draft is excluded from authoritative translations on /api/v1/glossary/gls_hypergolic
    const hyperRes = await getGlossaryTerm(
      new NextRequest("http://localhost:3000/api/v1/glossary/gls_hypergolic"),
      { params: Promise.resolve({ termId: "gls_hypergolic" }) }
    );
    expect(hyperRes.status).toBe(200);
    const hyperJson = await hyperRes.json();
    expect(hyperJson.term.translations).toHaveLength(0);
    expect(hyperJson.term.pending_draft_languages).toContain("hi");

    const glsExp = await getExport(
      new NextRequest("http://localhost:3000/api/v1/exports/glossary?format=json"),
      { params: Promise.resolve({ dataset: "glossary" }) }
    );
    expect(glsExp.status).toBe(200);
    expect(await glsExp.text()).not.toContain("machine_draft");

    const trailsRes = await getMuseumTrails(
      new NextRequest("http://localhost:3000/api/v1/museum/trails")
    );
    expect(trailsRes.status).toBe(200);
    const trailsJson = await trailsRes.json();
    expect(trailsJson.trails).toHaveLength(3);

    const trailDetail = await getMuseumTrailById(
      new NextRequest("http://localhost:3000/api/v1/museum/trails/akash-development-path"),
      { params: Promise.resolve({ trailId: "akash-development-path" }) }
    );
    expect(trailDetail.status).toBe(200);
    expect((await trailDetail.json()).trail.steps).toHaveLength(3);

    // Unauthenticated callers cannot read quarantined uploads or mutate glossary translations
    const unauthQuarantine = await getQuarantine(
      new NextRequest("http://localhost:3000/api/v1/editorial/quarantine")
    );
    expect(unauthQuarantine.status).toBe(401);

    // Unconfigured credentials fail-closed with 503
    const prevSecret = process.env.ATLAS_SESSION_SECRET;
    const prevCreds = process.env.ATLAS_ADMIN_CREDENTIALS;
    delete process.env.ATLAS_SESSION_SECRET;
    delete process.env.ATLAS_ADMIN_CREDENTIALS;
    try {
      const unconfLogin = await postEditorialLogin(
        new NextRequest("http://localhost:3000/api/v1/editorial/login", {
          method: "POST",
          body: JSON.stringify({ username: "aria", password: "secret" }),
        })
      );
      expect(unconfLogin.status).toBe(503);

      const sessRes = await getEditorialSession(
        new NextRequest("http://localhost:3000/api/v1/editorial/session")
      );
      expect(sessRes.status).toBe(200);
      expect((await sessRes.json()).configured).toBe(false);

      // Test env RBAC checks with researcher vs editor roles & CSRF Origin guard
      process.env.ATLAS_SESSION_SECRET = "api-test-session-secret-key-32-chars-ok";
      process.env.ATLAS_ADMIN_CREDENTIALS = "aria:researcher:p1,meera:editor:p2";

      const researcherTok = signEditorialSessionToken(
        { username: "aria", role: "researcher", display_name: "Aria (researcher)" },
        { secret: process.env.ATLAS_SESSION_SECRET }
      )!;
      const editorTok = signEditorialSessionToken(
        { username: "meera", role: "editor", display_name: "Meera (editor)" },
        { secret: process.env.ATLAS_SESSION_SECRET }
      )!;

      // Cross-origin mutation rejected with 403
      const csrfBlocked = await patchEditorialGlossary(
        new NextRequest("http://localhost:3000/api/v1/editorial/glossary/gls_eccm", {
          method: "PATCH",
          headers: {
            host: "localhost:3000",
            origin: "https://evil.example",
            cookie: `${EDITORIAL_SESSION_COOKIE}=${editorTok}`,
          },
          body: JSON.stringify({ languageTag: "fr", status: "approved" }),
        }),
        { params: Promise.resolve({ termId: "gls_eccm" }) }
      );
      expect(csrfBlocked.status).toBe(403);

      // Researcher lacks permission to promote quarantine or review translations -> 403 FORBIDDEN
      const researcherForbidden = await postQuarantinePromote(
        new NextRequest("http://localhost:3000/api/v1/editorial/quarantine/upl_any/promote", {
          method: "POST",
          headers: { cookie: `${EDITORIAL_SESSION_COOKIE}=${researcherTok}` },
        }),
        { params: Promise.resolve({ uploadId: "upl_any" }) }
      );
      expect(researcherForbidden.status).toBe(403);

      // Spoofed XSS file uploaded by researcher hits quarantine scanner & is rejected 400
      const spoofForm = new FormData();
      spoofForm.set(
        "file",
        new File(["<script>alert(1)</script>"], "evil.pdf", { type: "application/pdf" })
      );
      const spoofResp = await postQuarantine(
        new NextRequest("http://localhost:3000/api/v1/editorial/quarantine", {
          method: "POST",
          headers: { cookie: `${EDITORIAL_SESSION_COOKIE}=${researcherTok}` },
          body: spoofForm,
        })
      );
      expect(spoofResp.status).toBe(400);

      // Clean UTF-8 text upload succeeds into quarantine, then Editor promotes it
      const okForm = new FormData();
      okForm.set(
        "file",
        new File(["PIB Archival Verification Note: QRSAM 2019"], "note.txt", {
          type: "text/plain",
        })
      );
      const okUpResp = await postQuarantine(
        new NextRequest("http://localhost:3000/api/v1/editorial/quarantine", {
          method: "POST",
          headers: { cookie: `${EDITORIAL_SESSION_COOKIE}=${researcherTok}` },
          body: okUpRespOrForm(okForm),
        })
      );
      expect(okUpResp.status).toBe(201);
      const upJson = await okUpResp.json();
      expect(upJson.upload.scan_status).toBe("quarantined_extracted");

      const promResp = await postQuarantinePromote(
        new NextRequest(
          `http://localhost:3000/api/v1/editorial/quarantine/${upJson.upload.upload_id}/promote`,
          {
            method: "POST",
            headers: { cookie: `${EDITORIAL_SESSION_COOKIE}=${editorTok}` },
          }
        ),
        { params: Promise.resolve({ uploadId: upJson.upload.upload_id }) }
      );
      expect(promResp.status).toBe(200);
      expect((await promResp.json()).upload.scan_status).toBe("approved_promoted");
    } finally {
      if (prevSecret === undefined) delete process.env.ATLAS_SESSION_SECRET;
      else process.env.ATLAS_SESSION_SECRET = prevSecret;
      if (prevCreds === undefined) delete process.env.ATLAS_ADMIN_CREDENTIALS;
      else process.env.ATLAS_ADMIN_CREDENTIALS = prevCreds;
    }
  });

  it("Slice 6 & 7 API endpoints serve /api/v1/research-lab, /api/v1/compare, expanded /api/v1/media & Batch 06-07 dossiers", async () => {
    const labRes = await getResearchLab();
    expect(labRes.status).toBe(200);
    const labJson = await labRes.json();
    expect(labJson.mlLabReport.model_card.model_id).toBe("atlas-procedural-silhouette-mlp-v1");
    expect(labJson.releaseDiffs).toHaveLength(6);
    expect(labJson.timelineAnomalies.length).toBeGreaterThan(5);

    for (const slug of ["vl-shtil", "barak-1", "2k22-tunguska", "strela-igla-manpads"]) {
      const sysRes = await getSystemBySlug(
        new NextRequest(`http://localhost:3000/api/v1/systems/${slug}`),
        { params: Promise.resolve({ slug }) }
      );
      expect(sysRes.status).toBe(200);
    }

    const cmpRes = await getCompare(
      new NextRequest("http://localhost:3000/api/v1/compare?systems=akash,barak-8,strela-igla-manpads")
    );
    expect(cmpRes.status).toBe(200);
    const cmpJson = await cmpRes.json();
    expect(cmpJson.entries).toHaveLength(3);
    expect(cmpJson.editorialNotice).toContain("Not publicly verified");

    const medAllRes = await getMedia(new NextRequest("http://localhost:3000/api/v1/media"));
    expect(medAllRes.status).toBe(200);
    const medAllJson = await medAllRes.json();
    expect(medAllJson.media.length).toBeGreaterThanOrEqual(19);
  });
});

function okUpRespOrForm(f: FormData): FormData {
  return f;
}
