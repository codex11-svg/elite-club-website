import { pageMetadata, pages } from "@/lib/seo";

export const metadata = pageMetadata("/faculty", ...pages["/faculty"]);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
