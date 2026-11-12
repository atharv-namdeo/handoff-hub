import { app } from "../src/app.js";

// wait_for_messages and /messages?wait= hold a request for up to 25 s.
export const maxDuration = 60;

// Web-standard handler: Vercel's Node runtime calls fetch(Request) -> Response.
export default {
  fetch: (req: Request) => app.fetch(req),
};
