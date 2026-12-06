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
          background: "#071A2B",
          borderRadius: 34,
        }}
      >
        <svg width="128" height="128" viewBox="0 0 64 64">
          <path d="M10 20 L30 24 L30 52 L10 48 Z" fill="#FFFFFF" />
          <path
            d="M35 24 L54 20 L54 48 L35 52 Z"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path
            d="M32 47 C36 35 43 22 55 9"
            fill="none"
            stroke="#F28C28"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
    ),
    size
  );
}
