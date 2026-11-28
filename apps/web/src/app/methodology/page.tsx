import React from "react";
import Link from "next/link";
import { getAtlasService } from "@/application/atlas-service";
import { formatConflictStatusLabel } from "@/domain/invariants";

export const dynamic = "force-dynamic";

export default function MethodologyPage() {
  const atlas = getAtlasService();
  const glossary = atlas.listGlossary();
  const conflicts = atlas.listConflicts({}).conflicts;

  return (
    <div className="mx-auto max-w-[1400px] space-y-12 px-4 py-10 sm:px-6">
      <header className="max-w-3xl space-y-3">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#F3AE5C]">
          Editorial Policy, Evidence Standards &amp; Glossary
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
          How Every Claim Is Verified and Published
        </h1>
        <p className="text-sm leading-relaxed text-[#B0BEC5]">
          Bharat Air Defence Atlas operates as an independent, non-governmental educational archive.
          No single AI agent may self-approve factual records, and missing data is never coerced to
          zero.
        </p>
      </header>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-[4px] border border-[#263244] bg-[#121923] p-6">
          <h2 className="font-display text-xl font-bold text-[#F1F5F9]">Six-Tier Source Hierarchy</h2>
          <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[#B0BEC5]">
            <li><strong className="text-[#F1F5F9]">Primary Official:</strong> PIB, MoD/DDPMoD, Parliament replies, CAG reports, DRDO portals.</li>
            <li><strong className="text-[#F1F5F9]">Primary Industrial:</strong> BDL, BEL, HAL, and audited OEM filings.</li>
            <li><strong className="text-[#F1F5F9]">Secondary Specialist:</strong> Named defence reporters and specialist publications (checked for syndication/typos).</li>
            <li><strong className="text-[#F1F5F9]">Academic &amp; Archival:</strong> Peer-reviewed research and historical archives.</li>
            <li><strong className="text-[#F1F5F9]">Reference Databases:</strong> SIPRI, IISS, CSIS Missile Threat (methodology-checked).</li>
            <li><strong className="text-[#F1F5F9]">Community / OSINT:</strong> Leads only; never sole proof of a factual assertion.</li>
          </ol>
        </div>

        <div className="space-y-4 rounded-[4px] border border-[#263244] bg-[#121923] p-6">
          <h2 className="font-display text-xl font-bold text-[#F1F5F9]">
            Safety, Privacy &amp; Licensing Boundaries
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#B0BEC5]">
            <li>No live battery, radar, or launcher coordinates, radar coverage arcs, or tactical advice.</li>
            <li>No automatic ingestion of unreviewed user submissions into public search or AI indexes.</li>
            <li>Original structured compilation and procedural 2D/3D illustrations licensed CC BY 4.0; underlying official/media sources remain attributed to their publishers.</li>
          </ul>
          <div className="flex flex-wrap gap-2 pt-2">
            <a
              href="/api/v1/exports/systems?format=json"
              download
              className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-1.5 font-mono text-xs text-[#F3AE5C] hover:border-[#F3AE5C]"
            >
              Download Systems JSON
            </a>
            <a
              href="/api/v1/exports/claims?format=csv"
              download
              className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-1.5 font-mono text-xs text-[#F3AE5C] hover:border-[#F3AE5C]"
            >
              Download Claims CSV
            </a>
            <a
              href="/api/v1/exports/conflicts?format=csv"
              download
              className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-1.5 font-mono text-xs text-[#F3AE5C] hover:border-[#F3AE5C]"
            >
              Download Conflicts CSV
            </a>
            <a
              href="/api/v1/exports/coverage?format=json"
              download
              className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-1.5 font-mono text-xs text-[#F3AE5C] hover:border-[#F3AE5C]"
            >
              Download Coverage JSON
            </a>
            <a
              href="/api/v1/exports/timeline?format=csv"
              download
              className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-1.5 font-mono text-xs text-[#F3AE5C] hover:border-[#F3AE5C]"
            >
              Download Timeline CSV
            </a>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-[#F1F5F9]">
            Documented Conflicts &amp; Reconciliations ({conflicts.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/conflicts"
              className="rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F3AE5C] hover:border-[#F3AE5C]"
            >
              Open Full Conflict Explorer →
            </Link>
            <Link
              href="/evidence/coverage"
              className="rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
            >
              Evidence Coverage Rubric →
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {conflicts.map((cnf) => (
            <article
              key={cnf.conflict_id}
              className="space-y-2 rounded-[4px] border border-[#263244] bg-[#121923] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                <span className="text-[#F3AE5C]">{cnf.conflict_id}</span>
                <span className="rounded-[4px] border border-[#263244] bg-[#0B1016] px-2 py-0.5 text-[#B0BEC5]">
                  {formatConflictStatusLabel(cnf.status)}
                </span>
              </div>
              <h3 className="font-display text-base font-semibold text-[#F1F5F9]">
                <Link href={`/conflicts/${cnf.conflict_id}`} className="hover:text-[#F3AE5C]">
                  {cnf.topic}
                </Link>
              </h3>
              <p className="text-xs leading-relaxed text-[#B0BEC5]">{cnf.summary}</p>
              <p className="text-xs leading-relaxed text-[#F1F5F9]">
                <strong>Editorial Disposition:</strong> {cnf.editorial_disposition}
              </p>
              <Link
                href={`/conflicts/${cnf.conflict_id}`}
                className="inline-block font-mono text-xs text-[#F3AE5C] hover:underline"
              >
                Inspect Competing Claims &amp; History →
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-[#F1F5F9]">Technical Glossary</h2>
          <Link
            href="/glossary"
            className="rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F3AE5C] hover:border-[#F3AE5C]"
          >
            Open Multilingual EN/HI Lexicon ({glossary.length}) →
          </Link>
        </div>
        <dl className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {glossary.map((term) => (
            <div
              key={term.term_id}
              className="rounded-[4px] border border-[#263244] bg-[#121923] p-4"
            >
              <dt className="font-display text-sm font-semibold text-[#F3AE5C]">
                <Link href={`/glossary/${term.term_id}`} className="hover:underline">
                  {term.canonical_term}
                </Link>
              </dt>
              <dd className="mt-1 text-xs leading-relaxed text-[#B0BEC5]">{term.definition}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
