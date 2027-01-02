import { privateRobots } from "@/lib/seo";

export const metadata = { title: "Administration | The Elite Club", robots: privateRobots };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
