import { pageMetadata, pages } from "@/lib/seo";

export const metadata = pageMetadata("/media", ...pages["/media"]);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
