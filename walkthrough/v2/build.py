"""Builds the voiced walkthrough video for Skillnavora Work Radar (v2). Free tools: Edge text-to-speech, Playwright, ffmpeg."""
import asyncio, subprocess, os, html
import edge_tts
from playwright.sync_api import sync_playwright
from scenes import SCENES
W, H = 1920, 1080
VOICE = "en-IN-PrabhatNeural"
for d in ("slides", "audio", "clips"): os.makedirs(d, exist_ok=True)
def uri(n): return "file:///" + os.path.abspath(f"shots/{n}.png").replace("\\", "/")
def slide(i, s):
    label, title, bullets, pics, _ = s
    if pics[0].startswith("m_"):
        right = '<div class="phones">' + "".join(f'<div class="ph"><img src="{uri(p)}"></div>' for p in pics[:3]) + "</div>"
    else:
        right = f'<div class="win"><div class="bar"><i></i><i></i><i></i><span>work-radar · Skillnavora</span></div><img src="{uri(pics[0])}"></div>'
    lis = "".join(f"<li>{html.escape(b)}</li>" for b in bullets)
    return f"""<!doctype html><meta charset=utf-8><style>
*{{box-sizing:border-box}}body{{margin:0;width:{W}px;height:{H}px;background:linear-gradient(160deg,#0F3A31,#1D5C4F 60%,#2B6E5E);color:#F4F1EA;font-family:'Segoe UI',Arial,sans-serif;display:flex;overflow:hidden}}
.l{{width:690px;padding:80px 50px 60px 86px;display:flex;flex-direction:column;justify-content:center}}
.brand{{display:flex;align-items:center;gap:12px;font-weight:700;font-size:26px;margin-bottom:40px;color:#F4F1EA}}.brand i{{width:28px;height:28px;border-radius:50%;background:#F3B94A;box-shadow:0 0 0 6px rgba(243,185,74,.25)}}
.tag{{color:#F3B94A;font-size:25px;font-weight:700;letter-spacing:.06em;text-transform:uppercase}}
h1{{font-size:64px;line-height:1.08;margin:16px 0 34px;font-weight:700}}
ul{{margin:0;padding:0;list-style:none}}li{{font-size:30px;line-height:1.35;margin:0 0 18px;padding-left:34px;position:relative;color:#DCE8E3}}
li:before{{content:"";position:absolute;left:0;top:14px;width:14px;height:14px;border-radius:50%;background:#F2905F}}
.r{{flex:1;display:flex;align-items:center;justify-content:center;padding:50px 64px 50px 0}}
.win{{width:1130px;border-radius:18px;overflow:hidden;box-shadow:0 40px 90px -20px rgba(0,0,0,.55);background:#fff}}
.bar{{height:36px;background:#EDE8DD;display:flex;gap:8px;align-items:center;padding-left:14px;color:#6F7F7A;font-size:15px}}.bar i{{width:12px;height:12px;border-radius:50%;background:#C9C1B1}}.bar span{{margin-left:14px}}
.win img{{display:block;width:100%}}
.phones{{display:flex;gap:30px;align-items:center}}
.ph{{width:300px;height:650px;border:10px solid #0B2A24;border-radius:42px;overflow:hidden;background:#fff;box-shadow:0 40px 80px -20px rgba(0,0,0,.55)}}.ph img{{width:100%;height:100%;object-fit:cover;object-position:top}}
.n{{position:absolute;right:40px;bottom:24px;color:#9FC2B6;font-size:21px}}
</style><body><div class=l><div class=brand><i></i>Skillnavora · Work Radar</div><div class=tag>{html.escape(label)}</div><h1>{html.escape(title)}</h1><ul>{lis}</ul></div><div class=r>{right}</div><div class=n>{i+1} / {len(SCENES)}</div>"""
async def tts():
    for i, s in enumerate(SCENES):
        p = f"audio/s{i}.mp3"
        if not os.path.exists(p):
            await edge_tts.Communicate(s[4], VOICE, rate="+9%").save(p)
def dur(p): return float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",p]).decode())
asyncio.run(tts())
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge"); pg = b.new_page(viewport={"width": W, "height": H})
    for i, s in enumerate(SCENES):
        open(f"slides/s{i}.html", "w", encoding="utf-8").write(slide(i, s))
        pg.goto("file:///" + os.path.abspath(f"slides/s{i}.html").replace("\\", "/")); pg.wait_for_timeout(350)
        pg.screenshot(path=f"slides/s{i}.png")
    b.close()
lst, chapters, t = [], [], 0.0
for i, s in enumerate(SCENES):
    d = dur(f"audio/s{i}.mp3") + 0.8
    chapters.append(f"{int(t//60)}:{int(t%60):02d} {s[0]}: {s[1]}"); t += d
    subprocess.run(["ffmpeg","-y","-loglevel","error","-loop","1","-i",f"slides/s{i}.png","-i",f"audio/s{i}.mp3","-filter_complex",
      f"[0:v]scale=2400:-1,zoompan=z='min(1+0.00007*on,1.025)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={int(d*25)}:s={W}x{H}:fps=25,format=yuv420p[v];[1:a]apad=pad_dur=0.8[a]",
      "-map","[v]","-map","[a]","-t",f"{d:.2f}","-c:v","libx264","-preset","medium","-tune","stillimage","-crf","26","-c:a","aac","-b:a","128k",f"clips/c{i}.mp4"],check=True)
    lst.append(f"file 'clips/c{i}.mp4'")
open("list.txt","w").write("\n".join(lst))
subprocess.run(["ffmpeg","-y","-loglevel","error","-f","concat","-safe","0","-i","list.txt","-c","copy","-movflags","+faststart","Skillnavora-Work-Radar-Walkthrough.mp4"],check=True)
open("chapters.txt","w",encoding="utf-8").write("\n".join(chapters))
print("total seconds", round(t)); print("\n".join(chapters))
