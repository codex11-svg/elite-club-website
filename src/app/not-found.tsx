import Link from "next/link";
export default function NotFound() {
  return <section className="club-width py-44 text-center">
    <p className="text-[#1246b5] font-bold">404</p>
    <h1 className="text-5xl font-black mt-4">Page not found</h1>
    <p className="mt-4 mb-8">Check the address or explore the student hub.</p>
    <Link className="club-button primary" href="/">Return home</Link>
  </section>;
}
