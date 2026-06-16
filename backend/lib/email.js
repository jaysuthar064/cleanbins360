// Email via Resend. Fails soft — a send error never breaks signup.
const RESEND_KEY = process.env.RESEND_API_KEY;
const FROM = process.env.EMAIL_FROM || "Clean Bins 360 <onboarding@resend.dev>";

export async function sendEmail({ to, subject, html }) {
  if (!RESEND_KEY) return { skipped: true };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + RESEND_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [to], subject, html }),
    });
    const json = await res.json();
    return { ok: res.ok, json };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

export function abandonedEmail(o) {
  // o: { name, planName, bins, price, resumeUrl }
  var blue = "#133cd1";
  return '' +
'<div style="font-family:Poppins,Arial,sans-serif;max-width:560px;margin:0 auto;color:#1a1a1a">' +
  '<div style="background:' + blue + ';color:#fff;padding:24px;border-radius:14px 14px 0 0">' +
    '<h1 style="margin:0;font-size:22px">Your bins are still waiting 🗑️</h1>' +
  '</div>' +
  '<div style="border:1px solid #e3ecf7;border-top:none;border-radius:0 0 14px 14px;padding:24px">' +
    '<p>Hi ' + (o.name || 'there') + ', you were almost done signing up with Clean Bins 360 — finish in under a minute and we’ll get your bins fresh and clean.</p>' +
    (o.planName ? '<p style="color:#555">You were looking at: <strong>' + o.planName + (o.bins ? ' · ' + o.bins + ' bins' : '') + (o.price ? ' · $' + o.price : '') + '</strong></p>' : '') +
    '<table style="width:100%"><tbody><tr><td style="padding:14px 0 22px">' +
      '<a href="' + (o.resumeUrl || 'https://clean-bins-360.myshopify.com/pages/signup') + '" style="background:' + blue + ';color:#fff;text-decoration:none;font-weight:600;padding:12px 26px;border-radius:999px;display:inline-block">Finish my sign up &rarr;</a>' +
    '</td></tr></tbody></table>' +
    '<p style="color:#555;font-size:14px">Questions? Call <a href="tel:818-925-2467">818-925-BINS</a> or email <a href="mailto:hello@cleanbins360.com">hello@cleanbins360.com</a>.</p>' +
    '<p style="color:#9aa3b2;font-size:12px;margin-top:20px">Clean Bins 360 · Conejo Valley, CA</p>' +
  '</div>' +
'</div>';
}

export function welcomeEmail(o) {
  // o: { name, planName, bins, price, isSubscription, cadence, nextBillingLabel, manageUrl }
  var blue = "#133cd1";
  var billing = o.isSubscription
    ? '<p style="margin:0 0 6px"><strong>First service:</strong> charged today — $' + o.price + '</p>' +
      '<p style="margin:0 0 6px"><strong>Renews:</strong> ' + o.cadence + ', billed on the 1st of your service month' +
      (o.nextBillingLabel ? ' (next: ' + o.nextBillingLabel + ')' : '') + '</p>'
    : '<p style="margin:0 0 6px"><strong>Charged today:</strong> $' + o.price + ' (one-time, no recurring billing)</p>';

  var manageBtn = o.manageUrl
    ? '<tr><td style="padding:8px 0 24px"><a href="' + o.manageUrl + '" style="background:' + blue + ';color:#fff;text-decoration:none;font-weight:600;padding:12px 24px;border-radius:999px;display:inline-block">Manage my subscription &rarr;</a></td></tr>'
    : '';

  var referralBlock = o.referralCode
    ? '<div style="background:#f0f7ff;border-radius:12px;padding:16px 18px;margin:4px 0 16px">' +
        '<p style="margin:0 0 4px;font-weight:600">Refer friends — you both save 🎁</p>' +
        '<p style="margin:0;color:#555;font-size:14px">Share your code <strong style="color:' + blue + ';letter-spacing:1px">' + o.referralCode + '</strong> — friends get $' + (o.refereeDiscount || 10) + ' off their first service, and you get $' + (o.referrerCredit || 10) + ' in account credit.</p>' +
      '</div>'
    : '';

  return '' +
'<div style="font-family:Poppins,Arial,sans-serif;max-width:560px;margin:0 auto;color:#1a1a1a">' +
  '<div style="background:' + blue + ';color:#fff;padding:24px;border-radius:14px 14px 0 0">' +
    '<h1 style="margin:0;font-size:22px">Welcome to Clean Bins 360! 🎉</h1>' +
  '</div>' +
  '<div style="border:1px solid #e3ecf7;border-top:none;border-radius:0 0 14px 14px;padding:24px">' +
    '<p>Hi ' + (o.name || 'there') + ', thanks for signing up! Here are your details:</p>' +
    '<table style="width:100%;border-collapse:collapse;margin:8px 0 16px">' +
      '<tr><td style="padding:6px 0;color:#555">Plan</td><td style="padding:6px 0;text-align:right"><strong>' + o.planName + '</strong></td></tr>' +
      '<tr><td style="padding:6px 0;color:#555">Bins</td><td style="padding:6px 0;text-align:right"><strong>' + o.bins + '</strong></td></tr>' +
    '</table>' +
    billing +
    '<table style="width:100%"><tbody>' + manageBtn + '</tbody></table>' +
    referralBlock +
    '<p style="color:#555;font-size:14px">We’ll schedule your first service shortly and send a reminder. Questions? Call <a href="tel:818-925-2467">818-925-BINS</a> or email <a href="mailto:hello@cleanbins360.com">hello@cleanbins360.com</a>.</p>' +
    '<p style="color:#9aa3b2;font-size:12px;margin-top:20px">Clean Bins 360 · Conejo Valley, CA</p>' +
  '</div>' +
'</div>';
}
