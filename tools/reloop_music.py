"""Recoupe une BOUCLE PROPRE dans une musique du jeu qui boucle mal (silence au début, ou fin qui ne raccorde pas au début).
Cas d'origine (04/12/2026) : les deux musiques du Dreadnought (bossd_a, bossd_b) commencent par 0,8 s et 1,4 s de silence : un trou à chaque tour de boucle.

Méthode (la même que l'export des boss du monde 2, usine musik/scripts/export_monde2_boss_jeu.py, avec ses outils musicfactory.audio) :
  1. on repart du fichier d'origine (pris dans l'historique git, ORIG_REV : relancer l'outil redonne le même résultat) ;
  2. on repère où la musique commence vraiment, puis la grille des temps (120 BPM, 4 temps = 2 s) d'après les attaques des notes ;
  3. on cherche un début calé sur un premier temps de mesure, après le silence, et un nombre de mesures MULTIPLE DE 4 (les phrases musicales vont par 4 mesures :
     elles restent entières au raccord), tels que la dernière mesure de la boucle ressemble à celle qui précède le début (même niveau, mêmes fréquences) ;
  4. la fin de la boucle est fondue (puissance égale, 80 ms) avec le son qui précède le début : fin -> début sans clic ni trou ;
  5. mono 44,1 kHz, volume égalisé (-17 LUFS, comme les autres musiques de boss), MP3 léger, durée = mesures x 2 s exactement.
La durée de chaque boucle est affichée : la reporter dans MUSIC_LEN (src/audio/music-data.js), que le jeu lit pour boucler.
Lancer avec le Python du studio :  "D:\\IA chat\\usine musik\\studio\\.venv\\Scripts\\python.exe" tools\\reloop_music.py bossd_a bossd_b"""
import io, os, subprocess, sys
import numpy as np, soundfile as sf
from scipy import signal
STUDIO = r'D:\IA chat\usine musik\studio'; sys.path.insert(0, STUDIO)
from musicfactory import audio

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); MUSIC = os.path.join(ROOT, 'assets', 'audio', 'music')
ORIG_REV = 'ec9b77b'                      # dernier commit avec les fichiers d'origine
BEAT = 0.5; BAR = 2.0; XF_MS = 80; TARGET_LUFS = -17.0; SILENCE = 0.002


def original(key):
    raw = subprocess.run(['git', 'show', '%s:assets/audio/music/%s.mp3' % (ORIG_REV, key)], cwd=ROOT, capture_output=True, check=True).stdout
    x, sr = sf.read(io.BytesIO(raw), dtype='float32', always_2d=True); return x, sr


def onset_flux(m, sr, hop=256):
    f, t, S = signal.stft(m, sr, nperseg=1024, noverlap=1024 - hop); mag = np.abs(S)
    return np.concatenate([[0], np.maximum(0, np.diff(mag, axis=1)).sum(axis=0)]), sr / hop


def grid_phase(m, sr, t0):
    """Phase (s) des premiers temps de mesure : la position, modulo 2 s, où les attaques des notes (flux spectral) tombent le plus souvent, d'abord au temps puis à la mesure."""
    flux, fps = onset_flux(m, sr); t = np.arange(len(flux)) / fps; sel = t > t0 + 0.2; fl, tt = flux[sel], t[sel]
    cand = np.arange(0, BEAT, 0.005); bp = cand[np.argmax([fl[np.abs(((tt - c + BEAT / 2) % BEAT) - BEAT / 2) < 0.012].sum() for c in cand])]
    bars = [bp + i * BEAT for i in range(4)]
    return bars[int(np.argmax([fl[np.abs(((tt - c + BAR / 2) % BAR) - BAR / 2) < 0.012].sum() for c in bars]))]


def bar_rms(m, sr, a):
    i = int(a * sr); seg = m[i:i + int(BAR * sr)]; return np.sqrt((seg ** 2).mean()) + 1e-9


def spec(m, sr, a):
    seg = m[int(a * sr):int((a + BAR) * sr)]; s = np.abs(np.fft.rfft(seg * np.hanning(len(seg)))); f = np.fft.rfftfreq(len(seg), 1 / sr)
    v = np.array([s[(f >= lo) & (f < hi)].sum() for lo, hi in [(0, 150), (150, 600), (600, 2500), (2500, 8000)]]); return v / (v.sum() + 1e-9)


def choose(m, sr):
    dur = len(m) / sr; t0 = np.where(np.abs(m) > SILENCE)[0][0] / sr; ph = grid_phase(m, sr, t0); best = None
    starts = [ph + k * BAR for k in range(0, 8) if ph + k * BAR - BAR >= t0]          # la mesure qui précède le début doit être de la musique (c'est elle qui raccorde)
    for a in starts:
        for L in range(16, 29, 4):
            b = a + L * BAR
            if b > dur - 0.01: continue
            db = abs(20 * np.log10(bar_rms(m, sr, b - BAR) / bar_rms(m, sr, a - BAR))); sp = float(np.abs(spec(m, sr, b - BAR) - spec(m, sr, a - BAR)).sum())
            score = db / 6 + sp * 3 - L * 0.04
            if best is None or score < best[0]: best = (score, a, L, db, sp)
    if best is None: raise RuntimeError('aucune boucle possible')
    return dict(t0=t0, phase=ph, start=best[1], bars=best[2], db=best[3], spec=best[4])


def main(keys):
    for key in keys:
        x, sr = original(key); m = audio.mono(x)[:, 0]; ch = choose(m, sr); a = ch['start']; b = a + ch['bars'] * BAR
        loop = audio.make_loop(audio.mono(x), sr, a, b, XF_MS)
        if sr != 44100: loop = audio.resample(loop, sr, 44100); sr = 44100
        n = int(round(ch['bars'] * BAR * sr)); loop = loop[:n] if len(loop) >= n else np.vstack([loop, np.zeros((n - len(loop), 1), 'float32')])
        loop = audio.normalize_lufs(loop, sr, target=TARGET_LUFS, ceiling_db=-1.0)
        sf.write(os.path.join(MUSIC, key + '.mp3'), np.clip(loop, -1.0, 1.0), sr, format='MP3', compression_level=0.85)
        tl = audio.test_loop(loop)
        print('%s : musique dès %.3f s, temps forts à %.3f s + k x 2 s -> boucle de %.3f s à %.3f s, %d mesures = %d s (MUSIC_LEN), écart de niveau %.1f dB, écart de spectre %.3f, pire saut %.2f%s'
              % (key, ch['t0'], ch['phase'], a, b, ch['bars'], ch['bars'] * BAR, ch['db'], ch['spec'], tl['pire_saut'], ' CLIC' if tl['clic'] else ''), flush=True)


if __name__ == '__main__': main(sys.argv[1:] or ['bossd_a', 'bossd_b'])
