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
          background: "#071A2B",
          color: "#FFFFFF",
          padding: "72px 80px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <svg width="96" height="96" viewBox="0 0 64 64">
            <path d="M6 20 L30 24 L30 56 L6 52 Z" fill="#FFFFFF" />
            <path d="M34 24 L58 20 L58 52 L34 56 Z" fill="none" stroke="#FFFFFF" strokeWidth="3.5" />
            <path d="M32 50 C36 36 44 22 58 8" fill="none" stroke="#F28C28" strokeWidth="4.5" strokeLinecap="round" />
          </svg>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 44, fontWeight: 700 }}>Bharat Air Defence Atlas</div>
            <div style={{ fontSize: 20, letterSpacing: 6, color: "#A3B1BC", marginTop: 6 }}>INDEPENDENT ARCHIVE</div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.05, maxWidth: 980 }}>
            Indian SAM history, verified claim by claim.
          </div>
          <div style={{ fontSize: 26, color: "#C9D3DB", maxWidth: 980 }}>
            Primary records, documentary media and source conflicts, presented as an independent
            public-history archive. Not affiliated with the Government of India.
          </div>
        </div>
        <div style={{ display: "flex", height: 6, width: 220, background: "#F28C28" }} />
      </div>
    ),
    size
  );
}
