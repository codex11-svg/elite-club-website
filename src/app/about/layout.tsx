import { pageMetadata, pages } from "@/lib/seo";

export const metadata = pageMetadata("/about", ...pages["/about"]);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
