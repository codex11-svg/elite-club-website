import type { Collection, Entry } from "./discover";
import { readDocument } from "./privateStore";

function entry(collection: Collection, id: string, title: string, category: string, description: string, credit: string, link: string): Entry {
  return { collection, id, title, category, description, credit, link, image: "", source: "", date: "", draft: false, featured: false };
}

const starter: Entry[] = [
  entry("projects","builder","Builder Pass","Web app","Design a club pass, add a photo and export it as a PNG. The browser draws the preview on a canvas, while PostgreSQL keeps applications private.","React · Canvas · PostgreSQL","/join"),
  entry("projects","matcher","Domain Matcher","Quiz","Answer five questions about what you enjoy building. A weighted score recommends an ECS track and fills it into your application.","TypeScript · React","/join?quiz=1"),
  entry("projects","spinner","Build Spinner","Interactive","Spin for a project prompt when your team needs a starting point. Take the idea into your next weekend sprint.","The Elite Club","/#build-spinner"),
  entry("resources","brief","Project brief template","Template","Define a problem, divide the work and agree on one test that shows your prototype works.","Markdown · Editable","/guides/project-brief.md"),
  entry("resources","log","Lab notebook","Template","Record test conditions, expected results and observations so a teammate can reproduce your experiment.","CSV · Spreadsheet","/guides/lab-notebook.csv"),
  entry("resources","demo","Three-minute demo plan","Guide","Plan a short project presentation with a live test, a fallback and time for questions.","Markdown · Checklist","/guides/demo-plan.md"),
  entry("resources","review","Peer review checklist","Guide","Walk through setup, accessibility, privacy and handoff before sharing your web project.","Markdown · Checklist","/guides/peer-review.md"),
  entry("resources","github","GitHub Student Developer Pack","Tools","Explore GitHub Education’s collection of developer tools and learning offers. Check student verification requirements on GitHub.","GitHub Education","https://education.github.com/pack"),
  entry("opportunities","internships","AICTE Internship Portal","Internships","Filter internships by location and work mode. Check each listing for its own closing date, eligibility and application steps.","AICTE · India","https://internship.aicte-india.org/"),
  entry("opportunities","gsoc","Google Summer of Code","Open source","Explore mentoring organizations and prepare a project proposal. Check the program calendar before applying.","Google · Program guide","https://summerofcode.withgoogle.com/"),
  entry("opportunities","mlh","Major League Hacking","Hackathons","Find a hackathon that fits your schedule and interests. Check the organizer’s page for registration and team rules.","MLH · Event directory","https://mlh.io/"),
  entry("opportunities","pitch","Propose a workshop","Teaching","Pitch a hands-on session to the club. Include a learning goal, an estimated duration and the equipment students will need.","Proposal · Contact the club","/contact"),
  entry("opportunities","collaborate","Find a project team","Collaboration","Join the club and describe the kind of build you want to work on. Choose a track to help the team understand your interests.","For AIKTC ECS students","/join"),
  entry("opportunities","mentor","Ask for project feedback","Mentorship","Explore the faculty directory to find a relevant specialization. Prepare a short brief with your prototype and one specific question.","Faculty directory","/faculty"),
  entry("achievements","current","A third generation of builders","Leadership","Gen-2 took on student leadership for workshops, labs and campus projects in the ECS department.","2026 · Gen-2","/team?gen=2"),
  entry("achievements","tracks","Four technical tracks grow","Academics","The second generation expanded the club’s activities across AI and machine learning, cybersecurity, IoT and cloud computing.","2025–26 · Gen-1","/team?gen=1"),
  entry("achievements","founders","The Elite Club opens its doors","Founding","The inaugural student team launched the club under AIKTC’s Department of Electronics and Computer Science in New Panvel.","2024–25 · Gen-0","/team?gen=0"),
];

export const boardKey = "meta/discover.json";
export type Board = { version: number; items: Entry[] };
export function readBoard() {
  return readDocument<Board>(boardKey, { version: 0, items: starter });
}
