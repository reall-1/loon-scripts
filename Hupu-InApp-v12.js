// Loon: only process selected Hupu JSON lists. No logging or network calls.
(function () {
  try {
    const body = $response.body;
    if (typeof body !== "string" || body.length > 3000000) return $done({});
    const root = JSON.parse(body);
    let changed = false;
    const flag = v => v === true || v === 1 || v === "1";
    const ad = item => item && typeof item === "object" && (
      ["isAd","is_ad","isAdvert","isAdvertisement","isSponsored","is_sponsored"].some(k => flag(item[k])) ||
      ["type","cardType","card_type","moduleType","itemType","bizType","contentType","feedType"].some(k =>
        typeof item[k] === "string" && /^(ad|ads|advert|advertisement|sponsored|ad_card|ad_banner|广告)$/i.test(item[k])) ||
      ["badge","label","tagName","adLabel","cornerText"].some(k => item[k] === "广告" || item[k] === "商业推广")
    );
    const slots = /^(ads|adList|ad_list|adCards|adBanners|ad_banner_list|advertList|advertisements|sponsorAds|promotionBanners)$/i;
    function clean(obj, depth) {
      if (!obj || typeof obj !== "object" || depth > 18) return;
      for (const key of Object.keys(obj)) {
        const v = obj[key];
        if (Array.isArray(v)) {
          const next = slots.test(key) ? [] : v.filter(x => !ad(x));
          if (next.length !== v.length) { obj[key] = next; changed = true; }
          for (const x of next) clean(x, depth+1);
        } else clean(v, depth+1);
      }
    }
    clean({root}, 0);
    // Skip bodies containing long unquoted IDs.
    if (!changed || /(?:^|[:,\[\s])-?\d{16,}(?=\s*[,}\]])/.test(body)) return $done({});
    $done({body:JSON.stringify(root)});
  } catch (_) { $done({}); }
})();
