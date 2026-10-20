async function fetchPartners() {
  const params = "query=" + encodeURIComponent("metadata['is_partner']:'true'");
  const res = await stripe("customers/search?" + params + "&limit=100");
  const pList = res.data || [];
  
  // also fetch all referred customers to count quarterlies
  const refRes = await stripe("customers/search?query=" + encodeURIComponent("-metadata['referred_by_partner']:null") + "&limit=100");
  const refList = refRes.data || [];
  const counts = {};
  for (const c of refList) {
    if (c.metadata && c.metadata.plan === "quarterly") {
      const pId = c.metadata.referred_by_partner;
      counts[pId] = (counts[pId] || 0) + 1;
    }
  }

  return pList.map(p => ({
    id: p.id, name: p.name, email: p.email, code: p.metadata.partner_code, count: counts[p.id] || 0,
    owed: (counts[p.id] || 0) * 40
  }));
}

async function createPartner(f) {
  const code = String(f.code || "").trim().toUpperCase();
  if (!code) throw new Error("Partner code required.");
  const res = await stripe("customers/search?query=" + encodeURIComponent("metadata['partner_code']:'" + code + "'") + "&limit=1");
  if (res.data && res.data.length > 0) throw new Error("That code is already in use.");
  await stripe("customers", "POST", {
    name: String(f.name || "").trim(),
    email: String(f.email || "").trim(),
    metadata: { is_partner: "true", partner_code: code }
  });
  return code;
}

function partnersPage(partners, base, msg, err) {
  const rowHtml = partners.map(p => {
    const link = base + "/pages/signup?ref=" + p.code;
    return `<tr>
      <td data-label="Partner"><b>${esc(p.name)}</b><br><span class="muted" style="font-size:0.8rem">${esc(p.email)}</span></td>
      <td data-label="Code"><span class="code">${esc(p.code)}</span></td>
      <td data-label="Link"><input readonly value="${esc(link)}" onclick="this.select()" style="width:100%;min-width:180px;padding:6px;border:1px solid #dbe4f0;border-radius:6px;font-size:0.8rem;background:#f7f9fc"></td>
      <td data-label="Signups (Qtr)">${p.count}</td>
      <td data-label="Total Value"><b>$${p.owed}</b></td>
    </tr>`;
  }).join("");

  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Partner Referrals — Clean Bins 360</title><style>${PAGE_CSS}</style></head><body>
${navBar("partners")}
<div class="wrap">
  <h1>Partner Referral Program</h1>
  <p class="sub">Manage partners, their codes, and track quarterly ($40) signups.</p>
  ${err ? `<div class="err">${esc(err)}</div>` : ""}
  ${msg ? `<div style="background:#e7f7ed;color:#12683a;border:1px solid #b6e5c8;padding:11px 14px;border-radius:9px;margin-bottom:16px">${esc(msg)}</div>` : ""}
  
  <div class="daycard" style="padding:18px;margin-bottom:22px;background:linear-gradient(180deg,#eef5ff,#fff);border:1px solid #d5e3f7">
    <div class="daycard__h"><h2>Create a new partner</h2></div>
    <form method="POST" action="/api/admin" style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end">
      <input type="hidden" name="action" value="partner_new">
      <label style="display:flex;flex-direction:column;gap:5px;font-size:.82rem;color:#42506a;font-weight:600">Partner name
        <input name="name" type="text" required style="padding:11px 12px;border:1px solid #dbe4f0;border-radius:9px;font:inherit"></label>
      <label style="display:flex;flex-direction:column;gap:5px;font-size:.82rem;color:#42506a;font-weight:600">Email
        <input name="email" type="email" required style="padding:11px 12px;border:1px solid #dbe4f0;border-radius:9px;font:inherit"></label>
      <label style="display:flex;flex-direction:column;gap:5px;font-size:.82rem;color:#42506a;font-weight:600">Custom Code
        <input name="code" type="text" placeholder="e.g. MIKE20" required style="padding:11px 12px;border:1px solid #dbe4f0;border-radius:9px;font:inherit;text-transform:uppercase"></label>
      <button class="btn" type="submit" style="cursor:pointer">Create Partner</button>
    </form>
    <p class="muted" style="font-size:.82rem;margin:12px 0 0">This creates a partner record. It does NOT create a subscription or charge them.</p>
  </div>

  <div class="daycard">
    ${partners.length 
      ? `<table><thead><tr><th>Partner</th><th>Code</th><th>Referral Link</th><th>Qtr Signups</th><th>Total Value ($40/ea)</th></tr></thead><tbody>${rowHtml}</tbody></table>` 
      : `<div class="empty">No partners created yet.</div>`}
  </div>
</div></body></html>`;
}