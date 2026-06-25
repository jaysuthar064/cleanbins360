import { clearAdminCookie } from "../lib/auth.js";

// Clears the admin session and returns to the dashboard login.
export default function handler(req, res) {
  res.statusCode = 302;
  res.setHeader("Set-Cookie", clearAdminCookie());
  res.setHeader("Location", "/api/admin");
  res.end();
}
