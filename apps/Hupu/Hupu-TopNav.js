// 首页导航。仅记录计数，不输出请求地址、账号或响应正文。
let output = {};
let state = "skip";
try {
  const data = JSON.parse($response.body);
  const top = data.result && data.result.topNav;
  if ((data.status == null || Number(data.status) === 200) && top && Array.isArray(top.navs)) {
    const keep = top.navs.filter(item => {
      if (!item || typeof item !== "object") return true;
      if (item.type && String(item.type).toUpperCase() !== "HOME") return true;
      const en = String(item.en || "").trim().toLowerCase();
      const labels = [item.name, item.title, item.navName, item.cn]
        .filter(v => typeof v === "string" && v.trim()).map(v => v.trim());
      if (en === "hotrank" || labels.includes("综合体育")) return true;
      return ![[72, "videofeed", "视频"], [2, "buffer", "综合"]].some(([id, key, label]) => {
        const named = labels.includes(label);
        const coded = Number(item.navId) === id;
        if (labels.some(v => v !== label)) return false;
        if (en === key && (coded || named)) return true;
        return (coded && named) || (item.type === "HOME" && (named || en === key));
      });
    });
    state = top.navs.length + " -> " + keep.length;
    if (keep.length && keep.length < top.navs.length) {
      top.navs = keep;
      output.body = JSON.stringify(data);
    } else if (!keep.length) state = "empty guard";
  }
} catch (_) {
  state = "invalid response";
}
if (typeof console !== "undefined" && console.log) console.log("[HupuTopNav] " + state);
$done(output);
