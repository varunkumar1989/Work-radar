import asyncio, subprocess, sys, os, json, html
import edge_tts
from playwright.sync_api import sync_playwright
from scenes_full import SCENES
W, H = 1920, 1080
os.makedirs("slides", exist_ok=True); os.makedirs("audio", exist_ok=True); os.makedirs("clips", exist_ok=True)
VOICE = "en-US-AndrewNeural"
def uri(n): return "file:///" + os.path.abspath(f"shots/{n}.png").replace("\\", "/")
def slide(i, s):
    label, title, bullets, pics, _ = s
    if pics[0].startswith("m_"):
        imgs = "".join(f'<div class="ph"><img src="{uri(p)}"></div>' for p in pics[:3]) if len(pics) > 1 else f'<div class="ph"><img src="{uri(pics[0])}"></div>'
        right = f'<div class="phones">{imgs}</div>'
    else:
        right = f'<div class="win"><div class="bar"><i></i><i></i><i></i></div><img src="{uri(pics[0])}"></div>'
    lis = "".join(f"<li>{html.escape(b)}</li>" for b in bullets)
    return f"""<!doctype html><meta charset=utf-8><style>
*{{box-sizing:border-box}}body{{margin:0;width:{W}px;height:{H}px;background:#0B1226;color:#fff;font-family:Inter,Segoe UI,Arial,sans-serif;display:flex;overflow:hidden}}
.l{{width:700px;padding:90px 60px 60px 90px;display:flex;flex-direction:column;justify-content:center}}
.tag{{color:#7FB0FF;font-size:26px;font-weight:600;letter-spacing:.04em;text-transform:uppercase}}
h1{{font-size:68px;line-height:1.1;margin:18px 0 34px;font-weight:700}}
ul{{margin:0;padding:0;list-style:none}}li{{font-size:31px;line-height:1.35;margin:0 0 18px;padding-left:34px;position:relative;color:#D6E2FF}}
li:before{{content:"";position:absolute;left:0;top:15px;width:14px;height:14px;border-radius:50%;background:#2563EB}}
.r{{flex:1;display:flex;align-items:center;justify-content:center;padding:50px 70px 50px 0;background:radial-gradient(800px 600px at 60% 50%,#16224a,#0B1226)}}
.win{{width:1060px;border-radius:16px;overflow:hidden;box-shadow:0 40px 90px -20px #000;background:#fff}}
.bar{{height:34px;background:#E8ECF4;display:flex;gap:8px;align-items:center;padding-left:14px}}.bar i{{width:12px;height:12px;border-radius:50%;background:#B7C0D3}}
.win img{{display:block;width:100%}}
.phones{{display:flex;gap:34px;align-items:center}}
.ph{{width:300px;height:650px;border:10px solid #1b2547;border-radius:42px;overflow:hidden;background:#fff;box-shadow:0 40px 80px -20px #000}}.ph img{{width:100%;height:100%;object-fit:cover;object-position:top}}
.n{{position:absolute;right:40px;bottom:26px;color:#5b6b9a;font-size:22px}}
</style><body><div class=l><div class=tag>{html.escape(label)}</div><h1>{html.escape(title)}</h1><ul>{lis}</ul></div><div class=r>{right}</div><div class=n>Work Radar walkthrough · {i+1}/{len(SCENES)}</div>"""
async def tts():
    for i, s in enumerate(SCENES):
        p = f"audio/s{i}.mp3"
        if not os.path.exists(p):
            c = edge_tts.Communicate(s[4], VOICE, rate="-4%"); await c.save(p)
def dur(p): return float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",p]).decode())
asyncio.run(tts())
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge"); pg = b.new_page(viewport={"width": W, "height": H})
    for i, s in enumerate(SCENES):
        open(f"slides/s{i}.html", "w", encoding="utf-8").write(slide(i, s))
        pg.goto("file:///" + os.path.abspath(f"slides/s{i}.html").replace("\\", "/")); pg.wait_for_timeout(300)
        pg.screenshot(path=f"slides/s{i}.png")
    b.close()
lst = []; t = 0; chapters = []
for i, s in enumerate(SCENES):
    d = dur(f"audio/s{i}.mp3") + 0.7
    chapters.append(f"{int(t//60)}:{int(t%60):02d} {s[0]}: {s[1]}"); t += d
    # slow zoom-in on the slide, audio padded with a short pause
    subprocess.run(["ffmpeg","-y","-loglevel","error","-loop","1","-i",f"slides/s{i}.png","-i",f"audio/s{i}.mp3","-filter_complex",
      f"[0:v]scale=2400:-1,zoompan=z='min(1+0.00008*on,1.03)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={int(d*25)}:s={W}x{H}:fps=25,format=yuv420p[v];[1:a]apad=pad_dur=0.7[a]",
      "-map","[v]","-map","[a]","-t",f"{d:.2f}","-c:v","libx264","-preset","medium","-crf","24","-c:a","aac","-b:a","160k",f"clips/c{i}.mp4"],check=True)
    lst.append(f"file 'clips/c{i}.mp4'")
open("list.txt","w").write("\n".join(lst))
subprocess.run(["ffmpeg","-y","-loglevel","error","-f","concat","-safe","0","-i","list.txt","-c","copy","Work-Radar-Full-Walkthrough.mp4"],check=True)
open("chapters.txt","w",encoding="utf-8").write("\n".join(chapters))
print("total seconds", round(t)); print("\n".join(chapters))
