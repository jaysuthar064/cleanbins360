import crypto from "node:crypto";

// Direct Mailchimp Marketing API — used by the email-capture popup so a subscriber is
// added the moment they enter their email (the Zapier flow only fires on a paid signup).
//
// Needs two Vercel env vars:
//   MAILCHIMP_API_KEY   e.g. 0123abcd...-us19   (the data-centre is the bit after the dash)
//   MAILCHIMP_LIST_ID   the audience id
// If either is missing this no-ops cleanly, so the popup still works (the customer still
// gets their code) — they just won't be added to the list until the keys are set.

const KEY = process.env.MAILCHIMP_API_KEY || "";
const LIST = process.env.MAILCHIMP_LIST_ID || "";
const DC = KEY.includes("-") ? KEY.split("-").pop() : "";

export function mailchimpReady() { return Boolean(KEY && LIST && DC); }

function authHeader() {
  return "Basic " + Buffer.from("anystring:" + KEY).toString("base64");
}
async function mc(path, method, body) {
  const res = await fetch("https://" + DC + ".api.mailchimp.com/3.0/" + path, {
    method,
    headers: { Authorization: authHeader(), "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(json.detail || "Mailchimp error"); e.status = res.status; throw e; }
  return json;
}

// Upsert the subscriber (never overwrites an existing "subscribed" status), set merge
// fields (name/phone/address), then add tags. mergeFields is optional.
export async function subscribeToMailchimp(email, tags, mergeFields) {
  if (!mailchimpReady()) return { skipped: true };
  const clean = String(email || "").trim().toLowerCase();
  if (!clean) return { skipped: true };
  const hash = crypto.createHash("md5").update(clean).digest("hex");

  const body = { email_address: clean, status_if_new: "subscribed" };
  if (mergeFields && Object.keys(mergeFields).length) body.merge_fields = mergeFields;
  await mc("lists/" + LIST + "/members/" + hash, "PUT", body);

  const list = (tags || []).filter(Boolean);
  if (list.length) {
    await mc("lists/" + LIST + "/members/" + hash + "/tags", "POST", {
      tags: list.map((name) => ({ name, status: "active" })),
    });
  }
  return { ok: true };
}
