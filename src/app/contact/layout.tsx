import { pageMetadata, pages } from "@/lib/seo";

export const metadata = pageMetadata("/contact", ...pages["/contact"]);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
