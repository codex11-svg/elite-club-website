import { ImageResponse } from "next/og";

export const runtime = "edge";

export const alt = "The Elite Club — Dept. of Electronics & Computer Science, AIKTC";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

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
          background: "#F4F7FC",
          padding: "56px 64px",
          position: "relative",
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
          border: "12px solid #091529",
        }}
      >
        {/* Top bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              background: "#091529",
              color: "#F2A900",
              padding: "10px 24px",
              borderRadius: "999px",
              fontSize: "20px",
              fontWeight: 800,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            AIKTC · Dept. of ECS
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              background: "#F2A900",
              color: "#091529",
              border: "4px solid #091529",
              padding: "8px 20px",
              borderRadius: "999px",
              fontSize: "18px",
              fontWeight: 800,
              textTransform: "uppercase",
            }}
          >
            @eliteclub_aiktc
          </div>
        </div>

        {/* Center hero card */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            background: "#1246B5",
            color: "#FFFFFF",
            border: "6px solid #091529",
            borderRadius: "36px",
            padding: "44px 52px",
            boxShadow: "14px 14px 0px #091529",
          }}
        >
          <div
            style={{
              fontSize: "24px",
              fontWeight: 800,
              color: "#F2A900",
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              marginBottom: "10px",
            }}
          >
            Built Bold. Code Fresh.
          </div>
          <div
            style={{
              fontSize: "86px",
              fontWeight: 900,
              lineHeight: 0.98,
              letterSpacing: "-0.02em",
              textTransform: "uppercase",
              display: "flex",
            }}
          >
            The Elite Club
          </div>
          <div
            style={{
              fontSize: "28px",
              fontWeight: 500,
              color: "rgba(255,255,255,0.92)",
              marginTop: "18px",
              maxWidth: "900px",
              lineHeight: 1.35,
            }}
          >
            Where embedded hardware meets modern software — workshops, hackathons, IoT &amp; AI/ML projects at AIKTC, New Panvel.
          </div>
        </div>

        {/* Bottom pills */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", gap: "14px" }}>
            {["IoT & Embedded", "AI / ML", "Hackathons", "Workshops"].map((label) => (
              <div
                key={label}
                style={{
                  background: "#FFFFFF",
                  color: "#091529",
                  border: "4px solid #091529",
                  borderRadius: "999px",
                  padding: "8px 20px",
                  fontSize: "19px",
                  fontWeight: 800,
                }}
              >
                {label}
              </div>
            ))}
          </div>
          <div
            style={{
              fontSize: "19px",
              fontWeight: 700,
              color: "#43526B",
            }}
          >
            Gen-0 · Gen-1 · Gen-2
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
