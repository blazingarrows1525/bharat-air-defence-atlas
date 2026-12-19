import { ImageResponse } from "next/og";

export const alt = "Bharat Air Defence Atlas: independent, source-audited archive of Indian surface-to-air missile history";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Social preview card generated at build time from the brand tokens (midnight stage, Open Folio
 * mark). It contains no photograph, so it carries no third-party rights, and no corpus counts,
 * so it can never go stale.
 */
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0b0d10",
          color: "#e7eaee",
          padding: "72px 80px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <svg width="96" height="96" viewBox="0 0 64 64">
            <path d="M6 50 H58" stroke="#e7eaee" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="17" cy="41.5" r="1.8" fill="#7fa6c2" />
            <circle cx="21.8" cy="33.8" r="2.2" fill="#A8A0E4" />
            <circle cx="27.8" cy="27" r="2.6" fill="#C7A6BE" />
            <circle cx="34.8" cy="21.6" r="3" fill="#E8AE86" />
            <circle cx="42.4" cy="17.6" r="3.3" fill="#e3a83e" />
            <path d="M51.5 4.5 L53.7 10.8 L60 13 L53.7 15.2 L51.5 21.5 L49.3 15.2 L43 13 L49.3 10.8 Z" fill="#efbd62" />
          </svg>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 44, fontWeight: 700 }}>Bharat Air Defence Atlas</div>
            <div style={{ fontSize: 20, letterSpacing: 6, color: "#AEACCA", marginTop: 6 }}>INDEPENDENT ARCHIVE</div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.05, maxWidth: 980 }}>
            Indian SAM history, verified claim by claim.
          </div>
          <div style={{ fontSize: 26, color: "#CDCBE0", maxWidth: 980 }}>
            Primary records, documentary media and source conflicts, presented as an independent
            public-history archive. Not affiliated with the Government of India.
          </div>
        </div>
        <div style={{ display: "flex", height: 6, width: 220, background: "#e3a83e" }} />
      </div>
    ),
    size
  );
}
