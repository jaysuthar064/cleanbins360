  // Partners view
  if (/[?&]partners=1/.test(req.url || "")) {
    const q = (name) => { const m = (req.url || "").match(new RegExp("[?&]" + name + "=([^&]*)")); return m ? decodeURIComponent(m[1].replace(/\+/g, " ")) : ""; };
    let partners = [];
    let err = q("err");
    try { partners = await fetchPartners(); }
    catch (e) { err = err || ("Couldn't load partners: " + (e.message || "error")); }
    res.statusCode = 200;
    const base = "https://" + (req.headers.host || "cleanbins360.vercel.app");
    return res.end(partnersPage(partners, base, q("ok"), err));
  }