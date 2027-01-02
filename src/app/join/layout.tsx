import { pageMetadata, pages } from "@/lib/seo";

export const metadata = pageMetadata("/join", ...pages["/join"]);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
