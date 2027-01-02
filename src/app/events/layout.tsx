import { pageMetadata, pages } from "@/lib/seo";

export const metadata = pageMetadata("/events", ...pages["/events"]);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
