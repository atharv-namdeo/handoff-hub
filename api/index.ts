import { app } from "../src/app.js";

// Web-standard handler: Vercel's Node runtime calls fetch(Request) -> Response.
export default {
  fetch: (req: Request) => app.fetch(req),
};
