"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArchiveImage } from "../ArchiveImage";

export interface CollectionSystem {
  slug: string;
  name: string;
  role: string;
  photo: { src: string; width: number | null; height: number | null; title: string; credit: string } | null;
}

export interface CollectionGroup {
  key: string;
  title: string;
  subtitle: string;
  systems: CollectionSystem[];
}

/**
 * P7: every India system by name, grouped by how India came by it, with the photograph of
 * whichever one the reader is pointing at. One index in place of two overlapping card sections.
 */
export function CollectionIndex({ groups }: { groups: CollectionGroup[] }) {
  const all = groups.flatMap((g) => g.systems);
  const [slug, setSlug] = useState<string | null>(all.find((s) => s.slug === "akash")?.slug ?? all[0]?.slug ?? null);
  const active = all.find((s) => s.slug === slug) ?? null;
  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      <div className="space-y-10">
        {groups.map((g) => (
          <section key={g.key} aria-labelledby={`collection-${g.key}`}>
            <h3 id={`collection-${g.key}`} className="font-display text-xl font-semibold text-accent-ink">
              {g.title}
            </h3>
            <p className="mt-1 max-w-[68ch] text-sm leading-relaxed text-ink-2">{g.subtitle}</p>
            <ul className="mt-3 grid border-t border-line sm:grid-cols-2 sm:gap-x-8">
              {g.systems.map((s) => (
                <li key={s.slug} className="border-b border-line">
                  <Link
                    href={`/systems/${s.slug}`}
                    onMouseEnter={() => setSlug(s.slug)}
                    onFocus={() => setSlug(s.slug)}
                    className={`flex min-h-12 items-center py-2.5 hover:text-accent-ink ${s.slug === slug ? "lg:text-accent-ink" : "text-ink"}`}
                  >
                    <span className="font-display text-lg font-semibold leading-snug">{s.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {/* The preview repeats what each link already leads to, so it is for pointing readers only. */}
      {active && (
        <div aria-hidden="true" className="hidden lg:block">
          <figure className="sticky top-24">
            <div className="aspect-[4/5] max-h-[34rem] w-full overflow-hidden border border-line bg-surface">
              {active.photo ? (
                <ArchiveImage
                  key={active.slug}
                  src={active.photo.src}
                  alt=""
                  width={active.photo.width}
                  height={active.photo.height}
                  sizes="34vw"
                  className="p3-caption-in h-full w-full object-cover"
                />
              ) : (
                <p className="atlas-grid-bg flex h-full items-end p-6 text-base text-ink-2">No rights-cleared photograph yet.</p>
              )}
            </div>
            <figcaption className="mt-3">
              <span className="block font-display text-2xl font-bold leading-tight text-ink">{active.name}</span>
              <span className="mt-1 block text-sm text-ink-2">{active.role}</span>
              {active.photo && <span className="mt-1 block text-sm text-ink-3">Photograph: {active.photo.credit}</span>}
            </figcaption>
          </figure>
        </div>
      )}
    </div>
  );
}
