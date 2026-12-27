import { ImageResponse } from "next/og";

export const runtime = "edge";

export const alt = "Faculty Mentors — The Elite Club, Dept. of ECS, AIKTC";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function FacultyOpenGraphImage() {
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
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
          border: "12px solid #091529",
        }}
      >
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
              background: "#F2A900",
              color: "#091529",
              border: "4px solid #091529",
              padding: "10px 24px",
              borderRadius: "999px",
              fontSize: "20px",
              fontWeight: 800,
              textTransform: "uppercase",
            }}
          >
            Dept. of ECS · AIKTC New Panvel
          </div>
          <div
            style={{
              display: "flex",
              background: "#091529",
              color: "#F2A900",
              padding: "10px 24px",
              borderRadius: "999px",
              fontSize: "19px",
              fontWeight: 800,
              textTransform: "uppercase",
            }}
          >
            The Elite Club
          </div>
        </div>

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
              fontSize: "22px",
              fontWeight: 800,
              color: "#F2A900",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              marginBottom: "8px",
            }}
          >
            Faculty Mentors
          </div>
          <div
            style={{
              fontSize: "76px",
              fontWeight: 900,
              lineHeight: 0.98,
              textTransform: "uppercase",
              display: "flex",
            }}
          >
            Guiding Innovation
          </div>
          <div
            style={{
              fontSize: "26px",
              fontWeight: 500,
              color: "rgba(255,255,255,0.92)",
              marginTop: "18px",
              lineHeight: 1.35,
            }}
          >
            Dr Geeta Tushar Desai · Prof. Muhammed Ismaeel Ab Saeed Shaikh
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "14px",
          }}
        >
          {["Image Processing & ML", "Cyber Security", "Embedded Systems", "Networking"].map(
            (label) => (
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
            )
          )}
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
