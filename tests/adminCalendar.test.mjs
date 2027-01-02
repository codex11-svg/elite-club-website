import test from "node:test";
import assert from "node:assert/strict";
import {buildIcsFile} from "../src/lib/adminCalendar.ts";

const event = {id:2, date:"2030-10-19", time:"10:00 AM - 01:30 PM", title:"Workshop, Lab", description:"Part A\nPart B",clubRegistration:true};
test("Calendar exports preserve India time, link and title",()=>{
  const data = buildIcsFile(event,"https://example.org");
  assert.match(data,/DTSTART;TZID=Asia\/Kolkata:20301019T100000/);
  assert.match(data,/DTEND;TZID=Asia\/Kolkata:20301019T133000/);
  assert.ok(data.includes("Workshop\\, Lab") && data.includes("https://example.org/join?dashboard=1"));
});
test("Unstructured event times remain in all-day details",()=>{
  const data = buildIcsFile({...event,time:"After lunch"},"https://example.org");
  assert.match(data,/DTSTART;VALUE=DATE:20301019/);
  assert.match(data,/After lunch/);
});
