// 虎扑首页导航，仅处理完整栏目列表。保留热榜、自选栏目及综合体育。
let output = {};
try {
  const data = JSON.parse($response.body);
  const top = data.result.topNav;
  if (data.status === 200 && top.navVersion === 1732 && Array.isArray(top.navs)) {
    const keep = top.navs.filter(item => !(item.type === "HOME" && (
      (item.navId === 72 && item.en === "videofeed") ||
      (item.navId === 2 && item.en === "buffer")
    )));
    if (keep.length === top.navs.length - 2 && keep.some(item => item.en === "hotRank")) {
      top.navs = keep;
      // 让客户端刷新本地缓存，不覆盖服务器后续版本。
      top.navVersion = 1731;
      output.body = JSON.stringify(data);
    }
  }
} catch (_) {
  // 非预期响应原样放行。
}
$done(output);
