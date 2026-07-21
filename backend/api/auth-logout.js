import { clearCookie } from "../lib/auth.js";
import { siteUrl } from "../lib/site.js";

export default async function handler(req, res) {
  res.setHeader("Set-Cookie", clearCookie());
  res.statusCode = 302;
  res.setHeader("Location", siteUrl("/"));
  res.end();
}
