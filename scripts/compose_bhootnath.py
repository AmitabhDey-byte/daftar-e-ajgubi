"""Original playable Bhootnath Lane score. Run with numpy and soundfile."""
import math
from pathlib import Path

import numpy as np
import wave

SR = 44100
BPM = 106
BEAT = 60 / BPM
BARS = 24
FRAMES = round(SR * BARS * BEAT * 4)
DEGREE = [0, 2, 4, 5, 7, 9, 10]
RNG = np.random.default_rng(1924)
mix = np.zeros((FRAMES, 2))


def hz(note):
    octave, degree = divmod(note, 7)
    return 293.66477 * 2 ** ((DEGREE[degree] + octave * 12) / 12)


def time(length):
    return np.arange(round(length * SR)) / SR


def shape(t, attack, release):
    return np.clip(t/attack, 0, 1)**.77 * np.clip((t[-1]-t)/release, 0, 1)**1.7


def place(at, sound, pan, level):
    offset = round(SR * (at*BEAT + RNG.uniform(-.0045, .0045)))
    positions = (offset + np.arange(len(sound))) % FRAMES
    gains = [math.cos(pan*math.pi/2), math.sin(pan*math.pi/2)]
    mix[positions] += sound[:, None]*np.array(gains)*level


def strings(note, length, pick=.20):
    t = time(length+.23)
    f = hz(note)
    phase = 2*np.pi*f*t
    drift = .17*(1-np.exp(-t*35))
    sound = np.zeros_like(t)
    for h in range(1, 20):
        # Two bright steel strings plucked together. Upper partials decay into the body.
        color = (.55+.45*abs(math.sin(h*pick*math.pi)))/h**.94
        sound += (np.sin(h*(phase+drift))+.45*np.sin(h*(phase*1.0021+drift)+.12))*color*np.exp(-t*(1.9+h*.43))
    sound += RNG.normal(0,.15,len(t))*np.exp(-t*490)
    sound += .1*np.sin(phase*.5)*np.exp(-t*4)
    return sound*shape(t,.004,.21)


def flute(note, length, bend, vibrato):
    t = time(length+.13)
    f = hz(note)
    pitch = f*2**((bend*np.exp(-t*32)+vibrato*np.sin(2*np.pi*5.5*t)*np.clip((t-.09)*5,0,1))/12)
    p = 2*np.pi*np.cumsum(pitch)/SR
    air = RNG.normal(0,.026,len(t))
    air[1:] -= air[:-1]*.92
    tone = (.74*np.sin(p)+.16*np.sin(p*2+.17)+.09*np.sin(p*3)+.041*np.sin(p*5))
    return (tone+air)*shape(t,.044,.13)*(1-.09*t)


def reed(note, length):
    t = time(length+.14)
    p = 2*np.pi*hz(note)*t
    tone = np.sin(p) + .47*np.sin(2*p+.13) + .21*np.sin(3*p) + .13*np.sin(4*p)
    return tone*shape(t,.11,.15)*(.90+.10*np.sin(2*np.pi*4.1*t))


def drum(stroke):
    t = time(.36)
    hit = RNG.normal(0,1,len(t))
    hit[1:] -= hit[:-1]*.68
    sound = np.zeros_like(t)
    if stroke in ('dha','ge','dhin'):
        phase = 2*np.pi*(63*t+22*(1-np.exp(-t*14))/14)
        sound += (.88*np.sin(phase)+.24*np.sin(2*phase))*np.exp(-t*(9 if stroke=='dhin' else 13))
    if stroke!='ge':
        open_tone = stroke in ('dha','dhin','na')
        phase = 2*np.pi*hz(0)*t
        sound += (.48*np.sin(phase+.09)+.21*np.sin(phase*1.51)+.09*np.sin(phase*2.17))*np.exp(-t*(22 if open_tone else 84))
        sound += hit*.21*np.exp(-t*(115 if open_tone else 72))
    return sound*shape(t,.0025,.047)


def manjira():
    t = time(.29)
    return sum(np.sin(2*np.pi*f*t+p)*np.exp(-t*d)*a for f,p,d,a in (
        (1688,.1,42,.39),(2490,.93,39,.23),(3123,1.4,56,.41),(5101,0,52,.18)
    )) * shape(t,.0018,.052)


# Scale degrees relative to D. Two-bar calls, answers and a brighter middle section.
# (eighth-note position, scale degree, length in beats).
phrases = [
    [(0,0,.64),(2,2,.48),(3,4,.37),(4,5,.63),(6,4,.62)],
    [(0,2,.92),(2,1,.36),(3,0,.35),(4,1,.68),(6,2,.78)],
    [(0,4,.8),(2,5,.35),(3,7,.33),(4,9,.83),(6,7,.82)],
    [(0,5,.62),(2,4,.38),(3,2,.39),(4,1,.85),(6,0,.87)],
    [(0,7,.69),(2,9,.64),(4,11,.88),(6,9,.71)],
    [(0,7,.74),(2,5,.43),(3,4,.34),(4,7,.76),(6,5,.71)],
    [(0,4,.67),(2,5,.42),(3,4,.34),(4,2,.69),(6,1,.71)],
    [(0,0,1.52),(4,-3,.86),(7,-1,.39)],
]
layout=[0,1,2,3,0,1,2,3,4,5,2,3,4,5,6,7,0,1,2,3,4,5,6,7]
pedals = [0,-3,0,-3,0,-2,-3,0]
for bar, phrase in enumerate(layout):
    at=bar*4
    section=bar//8
    pedal=pedals[phrase]
    for eighth, note, dur in phrases[phrase]:
        place(at+eighth/2,strings(note,dur*BEAT),.31,.19 if section!=1 else .15)
        if (bar%4 in (1,2,3) or section==1) and eighth!=7:
            lead = note+7 if note<4 else note
            place(at+eighth/2+.038,flute(lead,dur*BEAT,-.67 if eighth in (0,4) else .27,.106),.67,.113)
    for eighth, note, level in [(0,pedal-7,.16),(3,pedal,.044),(4,pedal-3,.105),(7,pedal+4,.054)]:
        place(at+eighth/2,strings(note,.67*BEAT,.36),.44,level)
    for note in [pedal-7,pedal,4 if pedal==0 else pedal+4]:
        place(at+.05,reed(note,3.72*BEAT),.54,.017 if section==1 else .012)
    theka=('dha','ge','na','ti','na','ka','dhin','na')
    for i,stroke in enumerate(theka):
        level=(.215,.096,.12,.13,.16,.086,.18,.096)[i]
        place(at+i/2+(.006 if i%2 else 0),drum(stroke),.48 if i%2 else .56,level*(.84+RNG.random()*.28))
        if i in (3,7) and bar%4!=3:place(at+i/2,manjira(),.76,.064)
    if bar%4==3:
        for i,stroke in enumerate(('ti','na','dhin')):
            place(at+3.25+i*.25,drum(stroke),.56,.064)

# Stereo early reflections wrap across the seam like the instruments do.
dry = mix.copy()
for delay, level in [(.023,.115),(.047,.084),(.078,.066),(.123,.045),(.177,.039),(.238,.034),(.328,.026),(.391,.018)]:
    mix += np.roll(dry[:, ::-1], round(delay*SR), axis=0)*level
mix -= np.mean(mix, axis=0)
mix = np.tanh(mix*1.16)
mix *= .86/np.max(np.abs(mix))
root=Path(__file__).resolve().parents[1]
out=root/'.local/gameforge-score/arranged-bhootnath.wav'
out.parent.mkdir(parents=True,exist_ok=True)
with wave.open(str(out),'wb') as file:
    file.setnchannels(2)
    file.setsampwidth(2)
    file.setframerate(SR)
    file.writeframes((mix * 32767).astype('<i2').tobytes())
print(f'{len(mix)/SR:.2f} s, {out.stat().st_size//1024} KiB, RMS {20*np.log10(np.sqrt(np.mean(mix**2))):.1f} dBFS')
