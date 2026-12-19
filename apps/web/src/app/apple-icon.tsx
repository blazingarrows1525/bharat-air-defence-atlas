import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0b0d10",
          borderRadius: 34,
        }}
      >
        <svg width="132" height="132" viewBox="0 0 64 64">
          <path d="M6 50 H58" stroke="#e7eaee" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="17" cy="41.5" r="2.1" fill="#7fa6c2" />
          <circle cx="21.8" cy="33.8" r="2.5" fill="#A8A0E4" />
          <circle cx="27.8" cy="27" r="2.9" fill="#C7A6BE" />
          <circle cx="34.8" cy="21.6" r="3.3" fill="#E8AE86" />
          <circle cx="42.4" cy="17.6" r="3.6" fill="#e3a83e" />
          <path d="M51.5 4.5 L53.7 10.8 L60 13 L53.7 15.2 L51.5 21.5 L49.3 15.2 L43 13 L49.3 10.8 Z" fill="#efbd62" />
        </svg>
      </div>
    ),
    size
  );
}
