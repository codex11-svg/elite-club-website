import { pageMetadata } from "@/lib/seo";
import { notFound } from "next/navigation";
import { collections, sections, type Collection } from "@/lib/discover";
import { readBoard } from "@/lib/discoverStore";
import { campusDate } from "@/lib/eventStatus";
import CollectionView from "./CollectionView";

export const dynamic = "force-dynamic";

type Props = {searchParams: Promise<{closed?:string}>;params: Promise<{collection: string}>};
async function resolveCollection({params}: Props) {
  const {collection} = await params;
  const key = collection as Collection;
  if (!collections.includes(key)) notFound();
  return key;
}

export async function generateMetadata(props: Props) {
  const key = await resolveCollection(props);
  return pageMetadata("/" + key, sections[key].title, sections[key].intro);
}

export default async function CollectionPage(props: Props) {
  const key = await resolveCollection(props);
  const board = await readBoard();
  const items = board.items.filter(item => item.collection === key && !item.draft);
  const archive = (await props.searchParams).closed === "1";
  return <CollectionView initialArchive={archive} key={key + String(archive)} collection={key} items={items} initialDay={campusDate()} />;
}
