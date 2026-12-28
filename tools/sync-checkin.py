"""Refresh the selected Loon tasks. Never execute downloaded scripts."""
import json, re, subprocess, tempfile
from pathlib import Path
from urllib.request import urlopen

root = Path("apps/Checkin")
state = root / "upstream.json"
refs = json.loads(state.read_text())
repo = "MaYIHEI/paperclip"
def get(url):
    for i in range(3):
        try: return download(url)
        except OSError:
            if i == 2: raise

def download(url):
    with urlopen(url, timeout=35) as r:
        data = r.read(2500000)
    if not 100 < len(data) < 2500000 or b"<html" in data[:100].lower():
        raise ValueError(url)
    return data.decode().replace("\r\n", "\n")

def raw(path):
    return get("https://raw.githubusercontent.com/" + path)

def save(path, body, markers):
    if not all(marker in body for marker in markers):
        raise ValueError(f"Adapter mismatch in {path}")
    if path.suffix == ".js":
        subprocess.run(["node", "--check", "-"], input=body, text=True, check=True)
    path.write_text(body)

head = json.loads(get("https://api.github.com/repos/" + repo + "/git/ref/heads/main"))["object"]["sha"]
if not re.fullmatch("[a-f0-9]{40}", head):
    raise ValueError("Invalid upstream revision")
def source(ref, path):
    return raw(f"{repo}/{ref}/{path}")

# Preserve local WPS fixes and the custom report. Stop before publishing conflicts.
changed = False
for key, target, markers in [
    ("wps", Path("apps/WPS/wps.js"), ['"user_id":$'+'{uid}', "wps_status"]),
    ("summary", root / "summary.js", ["每日签到合集", "qd_status", "mobile_status", "const keys = [...own.keys()]"])
]:
    path = f"app/{key}/{key}.js"
    after = source(head, path)
    before = after if head == refs["paperclip"] else source(refs["paperclip"], path)
    merged = target.read_text()
    if before != after:
        changed = True
        with tempfile.TemporaryDirectory() as folder:
            a, b = Path(folder)/"base", Path(folder)/"new"
            a.write_text(before)
            b.write_text(after)
            merged = subprocess.check_output(["git","merge-file","-p",target,a,b], text=True)
    save(target, merged, markers)

plugin = root / "Checkin.plugin"
body = plugin.read_text()
up = source(head, "loon/paperclip-checkin/paperclip-checkin.lpx")
selected = {"agentrouter","qqmusic","pinduoduo","tuhu","wanda","heybox","mishop","newmixc"}
def tasks(src):
    result = {}
    for line in src.splitlines():
        if not line.startswith("cron ") or "MaYIHEI/paperclip/" not in line:
            continue
        m = re.search(r'/main/(?:app|miniprogram)/(\w+)/', line)
        if not m or m[1] not in selected:
            continue
        tag = re.search(r'tag="([^"]+)"', line)[1]
        if tag in result or "$"+"{merge}" not in line or "enable=$"+"{"+m[1]+"}" not in line:
            raise ValueError(tag)
        result[tag] = line
    return result
old, new = tasks(body), tasks(up)
if len(old) != 10 or old.keys() != new.keys():
    raise ValueError("Task selection changed")
for tag in old:
    body = body.replace(old[tag],new[tag])
if not set(re.findall(r'\$\{(\w+)\}',body)) <= set(re.findall(r'^(\w+)\s*=',body,re.M)) | {"url"}:
    raise ValueError("Unknown argument")
save(plugin, body, ["summary.js","mobile.js","qd.js"])

qd = raw("Yuheng0101/X/main/Tasks/QDReader/qdreader.js")
adapter, sep, _ = (root/"qd.js").read_text().partition("\n})();\n")
if not sep or len(qd)<10000 or "qdreader" not in qd.lower():
    raise ValueError("Check QDReader upstream")
save(root/"qd.js", adapter+sep+qd, ["qd_status","$notification.post"])

cm = Path("apps/CMCC/cmcc_sign.js").read_text()
anchor = "function cmccNotify(subtitle, body) {\n"
if cm.count(anchor)!=1:
    raise ValueError("Check China Mobile adapter")
save(root/"mobile.js", cm.replace(anchor,anchor+"    // reall-1 签到合集，仅记录签到状态与累计天数\n    if (typeof $argument === \"object\" && $argument && $argument.merge === true) {\n        var hit = subtitle.match(/^(今日已签到|签到成功)(（累计 \\d+ 天）)?/);\n        var s = hit ? \"ok\" : /CK/.test(subtitle) ? \"cookie\" : \"fail\";\n        var msg = hit ? hit[0] : s === \"cookie\" ? \"请重新获取登录信息\" : \"签到失败\";\n        try {\n            if ($persistentStore.write(JSON.stringify({v:1,t:Date.now(),s:s,msg:msg}),\"mobile_status\") !== false) return;\n        } catch (_) {}\n    }\n"), ["mobile_status","$argument.merge"])
if changed or old != new:
    state.write_text(json.dumps({"paperclip":head})+"\n")
