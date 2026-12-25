// 虎扑首页导航，仅处理完整栏目列表。保留热榜、自选栏目及综合体育。
let output = {};
try {
  const data = JSON.parse($response.body);
  const top = data.result.topNav;
  if (Number(data.status) === 200 && Array.isArray(top.navs)) {
    const keep = top.navs.filter(item => !(item.type === "HOME" && (
      (Number(item.navId) === 72 && item.en === "videofeed") ||
      (Number(item.navId) === 2 && item.en === "buffer")
    )));
    if (keep.length < top.navs.length && keep.some(item => item.en === "hotRank")) {
      top.navs = keep;
      // 保留服务端导航版本，避免冷启动时版本不一致。
      output.body = JSON.stringify(data);
    }
  }
} catch (_) {
  // 非预期响应原样放行。
}
$done(output);
