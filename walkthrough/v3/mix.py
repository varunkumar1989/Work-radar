"""Lays each narration line onto the recording at the moment it was spoken, then joins desktop, phone and closing card."""
import json, subprocess, os
M = json.load(open("marks.json"))
def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]).decode())
def voiced(video, marks, length, out, vf):
    inputs = ["-f", "concat", "-safe", "0", "-i", video]
    filt = []
    for k, (key, start) in enumerate(marks):
        inputs += ["-i", f"audio/{key}.mp3"]
        ms = int(start * 1000)
        filt.append(f"[{k+1}:a]adelay={ms}|{ms},aresample=48000[a{k}]")
    filt.append("".join(f"[a{k}]" for k in range(len(marks))) + f"amix=inputs={len(marks)}:normalize=0,apad[aout]")
    filt.append(f"[0:v]{vf},fps=25,format=yuv420p[vout]")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error"] + inputs + ["-filter_complex", ";".join(filt), "-map", "[vout]", "-map", "[aout]",
        "-t", f"{length:.2f}", "-c:v", "libx264", "-preset", "medium", "-crf", "24", "-c:a", "aac", "-b:a", "128k", "-ar", "48000", out], check=True)
os.makedirs("parts", exist_ok=True)
voiced(M["desk_video"], M["desk"], M["desk_len"], "parts/1_desk.mp4", "scale=1280:800,setsar=1")
# phone: centre the portrait recording on a branded background with a caption
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", "color=c=#0B2A6B:s=1280x800", "-frames:v", "1", "parts/bg.png"], check=True)
voiced(M["phone_video"], M["phone"], M["phone_len"], "parts/2_phone_raw.mp4", "scale=-2:740,pad=1280:800:(ow-iw)/2:(oh-ih)/2:color=#0B2A6B,setsar=1")
end_len = dur("audio/end.mp3") + 1.2
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-loop", "1", "-i", "parts/end.png", "-i", "audio/end.mp3", "-filter_complex", "[1:a]apad,aresample=48000[a];[0:v]fps=25,format=yuv420p[v]",
    "-map", "[v]", "-map", "[a]", "-t", f"{end_len:.2f}", "-c:v", "libx264", "-preset", "medium", "-tune", "stillimage", "-crf", "24", "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "parts/3_end.mp4"], check=True)
open("parts/list.txt", "w").write("file '1_desk.mp4'\nfile '2_phone_raw.mp4'\nfile '3_end.mp4'\n")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", "parts/list.txt", "-c", "copy", "-movflags", "+faststart", "Work-Radar-Walkthrough.mp4"], check=True)
print("total", round(dur("Work-Radar-Walkthrough.mp4")), "s,", round(os.path.getsize("Work-Radar-Walkthrough.mp4") / 1e6, 1), "MB")
