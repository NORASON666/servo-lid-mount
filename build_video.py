# 產生教學影片：macOS 美佳旁白 + 逐格截圖 + ffmpeg 合成，並輸出 SRT 字幕
import json, re, subprocess, shutil, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).parent; OUT = ROOT / 'build'; FPS = 15; PAD = 1.0; LEAD = 0.4
shutil.rmtree(OUT, ignore_errors=True); (OUT / 'f').mkdir(parents=True)

def chunks(say):
    parts = [p for p in re.split(r'(?<=[。！？])', say) if p.strip()]
    out = []
    for p in parts:
        if len(p) <= 50: out.append(p); continue
        cur = ''
        for q in re.split(r'(?<=，)', p):
            if len(cur) + len(q) > 46 and cur: out.append(cur); cur = ''
            cur += q
        if cur: out.append(cur)
    return out

with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); pg = b.new_page(viewport={'width': 1280, 'height': 720})
    pg.goto('http://localhost:8765/video.html'); pg.wait_for_function('window.ready', timeout=30000)
    says = pg.evaluate('STEPS_SAY')
    durs, caps, wavs = [], [], []
    for i, say in enumerate(says):
        a = OUT / f'a{i}.aiff'
        # 旁白念法：數字與英文照念
        spoken = say.replace('D5', 'D 5').replace('Quno', 'Q no').replace('A0', 'A 0').replace('A1', 'A 1')
        subprocess.run(['say', '-v', 'Meijia', '-r', '175', '-o', str(a), spoken], check=True)
        d = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(a)]).decode())
        durs.append(round(d + LEAD + PAD, 2)); wavs.append((a, d))
        cs = chunks(say); tot = sum(len(c) for c in cs); t = LEAD; row = []
        for c in cs:
            e = t + d * len(c) / tot; row.append({'s': round(t, 2), 'e': round(e + (PAD if c is cs[-1] else 0), 2), 'text': c}); t = e
        caps.append(row)
    pg.evaluate(f'window.DUR={json.dumps(durs)}; window.CAPS={json.dumps(caps, ensure_ascii=False)}')
    n = 0
    for i, d in enumerate(durs):
        for k in range(int(round(d * FPS))):
            pg.evaluate(f'renderStep({i},{k / FPS})')
            pg.screenshot(path=str(OUT / 'f' / f'{n:05d}.jpg'), type='jpeg', quality=92); n += 1
        print('scene', i, d, 's', flush=True)
    b.close()

# 音軌：每段旁白延遲 LEAD 秒，段尾補靜音
starts, t = [], 0.0
for d in durs: starts.append(t); t += d
inputs, filt = [], []
for i, (a, d) in enumerate(wavs):
    inputs += ['-i', str(a)]; ms = int((starts[i] + LEAD) * 1000)
    filt.append(f'[{i}:a]adelay={ms}|{ms}[d{i}]')
filt.append(''.join(f'[d{i}]' for i in range(len(wavs))) + f'amix=inputs={len(wavs)}:normalize=0,apad,atrim=0:{t}[a]')
subprocess.run(['ffmpeg', '-y', '-v', 'error', *inputs, '-filter_complex', ';'.join(filt), '-map', '[a]', '-ar', '44100', str(OUT / 'audio.m4a')], check=True)
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-framerate', str(FPS), '-i', str(OUT / 'f' / '%05d.jpg'), '-i', str(OUT / 'audio.m4a'),
                '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', '-preset', 'slow', '-c:a', 'aac', '-b:a', '96k', '-shortest', '-movflags', '+faststart', str(ROOT / 'video.mp4')], check=True)

def ts(x): h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60; return f'{h:02d}:{m:02d}:{int(s):02d},{int(round((s % 1) * 1000)):03d}'
lines, k = [], 1
for i, row in enumerate(caps):
    for c in row:
        lines += [str(k), f'{ts(starts[i] + c["s"])} --> {ts(starts[i] + min(c["e"], durs[i]))}', c['text'], '']; k += 1
(ROOT / 'video.srt').write_text('\n'.join(lines), encoding='utf-8')
print('total', round(t, 1), 's')
(ROOT / 'video.vtt').write_text('WEBVTT\n\n' + '\n'.join(lines).replace(',', '.') if False else 'WEBVTT\n\n' + '\n'.join(l.replace(',', '.') if '-->' in l else l for l in lines), encoding='utf-8')
