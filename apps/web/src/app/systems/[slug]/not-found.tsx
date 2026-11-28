import React from "react";
import Link from "next/link";
import { ArrowLeft, ShieldWarning } from "@phosphor-icons/react/dist/ssr";

export default function SystemDossierNotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-8 space-y-5">
        <div className="flex items-center gap-2.5 font-mono text-xs uppercase tracking-widest text-[#F3AE5C]">
          <ShieldWarning size={18} weight="bold" aria-hidden="true" />
          <span>System Not Verified or Not Found · HTTP 404</span>
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9]">
          This system does not have a published dossier yet.
        </h1>

        <p className="text-sm leading-relaxed text-[#B0BEC5]">
          Only SAM families whose identity, variants, dates, and primary sources have passed
          evidence audit receive public dossier routes. Unverified candidate programmes remain listed
          transparently in the Discovery Register with zero guessed specifications.
        </p>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            href="/catalogue"
            className="inline-flex items-center gap-2 rounded-[4px] bg-[#E08E36] px-4 py-2.5 text-sm font-semibold text-[#0B1016] hover:bg-[#F3AE5C]"
          >
            <ArrowLeft size={15} weight="bold" aria-hidden="true" />
            <span>Return to Verified Catalogue &amp; Candidate Register</span>
          </Link>
          <Link
            href="/systems/akash"
            className="inline-flex items-center rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-4 py-2.5 text-sm font-medium text-[#F1F5F9] hover:border-[#F3AE5C]"
          >
            <span>Open Akash Dossier</span>
          </Link>
          <Link
            href="/systems/vlsrsam"
            className="inline-flex items-center rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-4 py-2.5 text-sm font-medium text-[#F1F5F9] hover:border-[#F3AE5C]"
          >
            <span>Open VL-SRSAM Dossier</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
