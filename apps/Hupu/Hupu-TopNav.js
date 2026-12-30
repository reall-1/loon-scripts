// 首页导航。仅记录计数，不输出请求地址、账号或响应正文。
let output = {};
let state = "skip";
try {
  const data = JSON.parse($response.body);
  const top = data.result && data.result.topNav;
  if ((data.status == null || Number(data.status) === 200) && top && Array.isArray(top.navs)) {
    const keep = top.navs.filter(item => {
      if (!item || typeof item !== "object") return true;
      const en = String(item.en || "").trim().toLowerCase();
      const labels = [item.name, item.title, item.navName, item.cn]
        .filter(v => typeof v === "string" && v.trim()).map(v => v.trim());
      const names = labels.concat([item.displayName, item.navTitle, item.zh, item.text])
        .filter(v => typeof v === "string").map(v => v.replace(/[\s\u200b-\u200d\ufeff]/g, ""));
      const type = String(item.type || "").trim().toUpperCase();
      if (en === "hotrank" || names.some(v => v.includes("综合体育") || v === "热榜")) return true;
      if (/CUSTOM|USER|SELF|FAVORITE/.test(type)) return true;
      // 显示名和内部名称可能不同。仅匹配完整栏目名。
      const buffer = en === "buffer" && Number(item.navId) === 2;
      if (buffer || (names.includes("综合") &&
          (!type || type === "HOME" || en === "buffer" || Number(item.navId) === 2))) return false;
      if (item.type && String(item.type).toUpperCase() !== "HOME") return true;
      return ![[72, "videofeed", "视频"], [2, "buffer", "综合"]].some(([id, key, label]) => {
        const named = labels.includes(label);
        const coded = Number(item.navId) === id;
        if (labels.some(v => v !== label)) return false;
        if (en === key && (coded || named)) return true;
        return (coded && named) || (item.type === "HOME" && (named || en === key));
      });
    });
    state = top.navs.length + " -> " + keep.length +
      " 综合标识=" + top.navs.filter(v => v && (Number(v.navId) === 2 || v.en === "buffer")).length;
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
