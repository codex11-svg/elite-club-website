import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Faculty Mentors",
  description:
    "Meet the faculty mentors guiding The Elite Club under the Department of Electronics & Computer Science Engineering, AIKTC New Panvel.",
  openGraph: {
    title: "Faculty Mentors | The Elite Club — AIKTC",
    description:
      "Meet Dr Geeta Tushar Desai & Prof. Muhammed Ismaeel Ab Saeed Shaikh — the faculty mentors guiding The Elite Club at AIKTC, Dept. of ECS.",
    url: "/faculty",
    siteName: "The Elite Club | AIKTC",
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Faculty Mentors | The Elite Club — AIKTC",
    description:
      "Meet the faculty mentors guiding The Elite Club under the Dept. of Electronics & Computer Science, AIKTC.",
  },
};

export default function FacultyLayout({ children }: { children: ReactNode }) {
  return children;
}
