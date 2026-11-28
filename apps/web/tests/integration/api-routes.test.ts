import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { GET as getSystems } from "../../src/app/api/v1/systems/route";
import { GET as getSystemBySlug } from "../../src/app/api/v1/systems/[slug]/route";
import { POST as postAssistant } from "../../src/app/api/v1/assistant/query/route";
import { POST as postCorrection } from "../../src/app/api/v1/corrections/route";
import { GET as getExport } from "../../src/app/api/v1/exports/[dataset]/route";
import { GET as getMedia } from "../../src/app/api/v1/media/route";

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

    const notFound = await getSystemBySlug(new NextRequest("http://localhost:3000/api/v1/systems/s-400"), {
      params: Promise.resolve({ slug: "s-400" }),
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
});
