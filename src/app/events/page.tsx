import { connection } from "next/server";
import EventList from "./EventList";

export default async function EventsPage() {
  await connection();
  return <EventList />;
}
