import { pageMetadata, pages } from "@/lib/seo";

export const metadata = pageMetadata("/team", ...pages["/team"]);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
