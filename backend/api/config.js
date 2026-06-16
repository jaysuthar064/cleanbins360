import { cors } from "../lib/stripe.js";

// Public config for the signup frontend (publishable key is safe to expose).
export default function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  res.status(200).json({
    publishableKey: process.env.STRIPE_PUBLISHABLE_KEY || "",
    ready: Boolean(process.env.STRIPE_SECRET_KEY),
  });
}
