import test from "node:test";
import assert from "node:assert/strict";
import { campusDate, isPastEvent, registration, validEventDate } from "../src/lib/eventStatus.ts";

const event = { date: "2027-02-10", isPast: false, registrationLink: "https://example.org/apply", registered: 4, spots: 5 };

test("events expire at midnight in India, including for visitors abroad", () => {
  assert.equal(isPastEvent(event, campusDate(new Date("2027-02-10T18:29:59Z"))), false);
  assert.equal(isPastEvent(event, campusDate(new Date("2027-02-10T18:30:00Z"))), true);
  assert.equal(isPastEvent({ ...event, isPast: true }, "2027-02-01"), true);
});

test("only open events with valid links offer registration", () => {
  assert.equal(registration(event).href, event.registrationLink);
  for (const patch of [{ isPast: true }, { isDraft: true }, { registered: 5 },
    { spots: undefined, capacity: 3 }, { date: "2027-02-29" }, { registrationLink: "#" },
    { registrationLink: "https://" }, { registrationLink: "mailto:club@example.org" }]) {
    assert.equal(registration({ ...event, ...patch }).href, undefined);
  }
  assert.equal(validEventDate("2028-02-29"), true);
});

test("opt-in club events use the dashboard and still respect capacity", () => {
  const club = { ...event, clubRegistration: true, registrationLink: "" };
  assert.equal(registration(club).href, "/join?dashboard=1#build-my-pass");
  assert.equal(registration({ ...club, registered: 5 }).href, undefined);
});
