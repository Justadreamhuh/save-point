#!/usr/bin/env python3
"""Render public-domain Mutopia MIDI with FreePats CC0 Kawai upright.
Requirements: Python 3 and NumPy; libfluidsynth.so.3, libarchive.so.13, ffmpeg.
Run within folder containing bach-1.mid, bach-2.mid, satie-1.mid and
UprightPianoKW-SF2-20220221.7z (see credits.md for exact URLs and SHA-256).
"""
from collections import defaultdict
from ctypes import CDLL, POINTER, byref, c_char_p, c_double, c_int, c_int16, c_long, c_size_t, c_void_p
from pathlib import Path
import math
import struct
import subprocess
import sys
import tempfile
import wave

import numpy as np

HERE = Path(__file__).resolve().parent
SR = 24000
TRACKS = {
    # (playback time multiplier, source excerpt stop, fade-out)
    "bach-1": (.74, 76.0, 2.7),  # C-major cadence at the end of measure 19.
    "bach-2": (1.015, None, 1.75),  # Full short piece, including its final cadence.
    "satie-1": (1.035, 48.0, 2.7),  # Opening two statements, measures 1–16.
}


def call(lib, name, args, ret=c_int):
    f = getattr(lib, name)
    f.argtypes = args
    f.restype = ret
    return f


def extract_soundfont(archive, output):
    """Extract only the score renderer's single expected SF2, never pathnames."""
    arc = CDLL("libarchive.so.13")
    read = call(arc, "archive_read_new", [], c_void_p)()
    call(arc, "archive_read_support_filter_all", [c_void_p])(read)
    call(arc, "archive_read_support_format_7zip", [c_void_p])(read)
    open_archive = call(arc, "archive_read_open_filename", [c_void_p, c_char_p, c_size_t])
    next_header = call(arc, "archive_read_next_header", [c_void_p, POINTER(c_void_p)])
    entry_path = call(arc, "archive_entry_pathname", [c_void_p], c_char_p)
    read_data = call(arc, "archive_read_data", [c_void_p, c_void_p, c_size_t], c_long)
    free_archive = call(arc, "archive_read_free", [c_void_p])
    try:
        if open_archive(read, bytes(archive), 65536) != 0:
            raise ValueError("Cannot open soundfont 7z archive")
        entry = c_void_p()
        while next_header(read, byref(entry)) == 0:
            if entry_path(entry).lower().endswith(b".sf2"):
                from ctypes import create_string_buffer
                buf = create_string_buffer(65536)
                with output.open("wb") as f:
                    while (n := read_data(read, buf, 65536)) > 0:
                        f.write(buf.raw[:n])
                if n < 0 or output.stat().st_size < 1_000_000:
                    raise ValueError("Could not decode complete soundfont")
                return
        raise ValueError("Expected SF2 not found in source archive")
    finally:
        free_archive(read)


def read_midi(data):
    """Return note (start, stop, pitch, velocity, channel) and score metadata."""
    if data[:4] != b"MThd" or len(data) < 14:
        raise ValueError("Expected Standard MIDI")
    header_size, fmt, num_tracks, ppqn = struct.unpack_from(">IHHH", data, 4)
    if fmt not in (0, 1) or not 1 <= ppqn < 32768:
        raise ValueError("Expected synchronous ticks-per-quarter format")
    pos = 8 + header_size
    tempos = [(0, 500000)]
    notes = []
    measures = []
    keys = []

    def varlength():
        nonlocal pos
        value = 0
        while True:
            b = data[pos]
            pos += 1
            value = (value << 7) | (b & 127)
            if b < 128:
                return value

    for _ in range(num_tracks):
        if data[pos:pos+4] != b"MTrk":
            raise ValueError("Missing MIDI track")
        end = pos + 8 + struct.unpack_from(">I", data, pos+4)[0]
        pos += 8
        tick = 0
        running = 0
        current = defaultdict(list)
        while pos < end:
            tick += varlength()
            status = data[pos]
            if status < 128:
                status = running
            else:
                pos += 1
                if status < 240:
                    running = status
            if status == 255:
                kind = data[pos]
                pos += 1
                size = varlength()
                blob = data[pos:pos+size]
                pos += size
                if kind == 81:
                    tempos.append((tick, int.from_bytes(blob, "big")))
                if kind == 88:
                    measures.append((tick, blob[0], 2**blob[1]))
                if kind == 89:
                    keys.append((tick, int.from_bytes(blob[:1], "big", signed=True), blob[1]))
            elif status in (240, 247):
                size = varlength()
                pos += size
            elif status >= 240 or not status:
                raise ValueError(f"Unexpected MIDI status: {status}")
            else:
                kind, ch = status >> 4, status & 15
                size = 1 if kind in (12, 13) else 2
                msg = data[pos:pos+size]
                pos += size
                if kind in (8, 9):
                    pitch, velocity = msg
                    pair = (ch, pitch)
                    if kind == 9 and velocity:
                        current[pair].append((tick, velocity))
                    elif current[pair]:
                        start, vel = current[pair].pop(0)
                        if start < tick:
                            notes.append((start, tick, pitch, vel, ch))
        if any(current.values()):
            raise ValueError("Unclosed notes in source MIDI")
    tempos.sort(key=lambda x:x[0])
    moment = []
    offset = 0.0
    for i,(tick,tempo) in enumerate(tempos):
        if i:
            prev,old_tempo = tempos[i-1]
            offset += (tick-prev)*old_tempo/ppqn/1e6
        moment.append((tick,tempo,offset))
    def seconds(tick):
        for start,tempo,offset in reversed(moment):
            if tick >= start:
                return offset + (tick-start)*tempo/ppqn/1e6
        raise ValueError("Missing MIDI tempo")
    rendered = sorted((seconds(a),seconds(b),p,v,c) for a,b,p,v,c in notes)
    return rendered, ppqn, tempos, sorted(set(measures)), sorted(set(keys))


def play(sfont, notes, speed, end):
    lib = CDLL("libfluidsynth.so.3")
    sets = call(lib,"new_fluid_settings",[],c_void_p)()
    setnum = call(lib,"fluid_settings_setnum",[c_void_p,c_char_p,c_double])
    setint = call(lib,"fluid_settings_setint",[c_void_p,c_char_p,c_int])
    setnum(sets,b"synth.sample-rate",SR)
    setnum(sets,b"synth.gain",0.8)
    setnum(sets,b"synth.reverb.room-size",0.28)
    setnum(sets,b"synth.reverb.damp",0.72)
    setnum(sets,b"synth.reverb.level",0.19)
    setnum(sets,b"synth.reverb.width",0.40)
    setint(sets,b"synth.chorus.active",0)
    synth = call(lib,"new_fluid_synth",[c_void_p],c_void_p)(sets)
    try:
        sfont_id = call(lib,"fluid_synth_sfload",[c_void_p,c_char_p,c_int])(synth,bytes(sfont),0)
        if sfont_id < 0:
            raise ValueError("Upright piano failed to load")
        select = call(lib,"fluid_synth_program_select",[c_void_p,c_int,c_int,c_int,c_int])
        for ch in range(16):
            if select(synth,ch,sfont_id,0,0) != 0:
                raise ValueError("Soundfont lacks the requested acoustic upright")
        noteon = call(lib,"fluid_synth_noteon",[c_void_p,c_int,c_int,c_int])
        noteoff = call(lib,"fluid_synth_noteoff",[c_void_p,c_int,c_int])
        write=call(lib,"fluid_synth_write_s16",[c_void_p,c_int,c_void_p,c_int,c_int,c_void_p,c_int,c_int])
        # Balance the accompaniment without changing the notes of the score.
        perf = []
        length = int(end*SR)
        center_velocity=float(np.median([note[3] for note in notes]))
        for i,(a,b,pitch,velocity,ch) in enumerate(notes):
            t0 = round((a*speed+.040)*SR)
            t1 = round((b*speed+.040)*SR)
            if t0 >= length:
                continue
            v = round(53 + .22*(velocity-center_velocity) + 2.5*math.sin(i*.79) + 2.0*math.sin(a*1.16) + (3 if pitch>=65 else -2))
            perf.append((t0,True,ch,pitch,min(68,max(35,v))))
            if t1 < length:
                perf.append((t1,False,ch,pitch,0))
        pcm = np.empty((length,2),dtype="<i2")
        p = pcm.ctypes.data
        at = 0
        for time,on,ch,pitch,v in sorted(perf):
            if time > at:
                assert write(synth,time-at,p+at*4,0,2,p+at*4,1,2)==0
                at = time
            if on:
                noteon(synth,ch,pitch,v)
            else:
                noteoff(synth,ch,pitch)
        if at < length:
            assert write(synth,length-at,p+at*4,0,2,p+at*4,1,2)==0
        return pcm.astype(np.float32).mean(axis=1)/32768
    finally:
        call(lib,"delete_fluid_synth",[c_void_p],None)(synth)
        call(lib,"delete_fluid_settings",[c_void_p],None)(sets)


def main():
    scores = {}
    for name, config in TRACKS.items():
        midi = (HERE/f"{name}.mid").read_bytes()
        notes, ppqn, tempos, measures, keys = read_midi(midi)
        scores[name] = (notes,config)
        print(name, "length=",round(max(x[1] for x in notes),3), "count=",len(notes),
              "pitch=", (min(x[2] for x in notes),max(x[2] for x in notes)), "first audio notes=", [x for x in notes if x[0]<.5][:10],
              "PPQN=",ppqn,"tempos=",tempos[:8],"meter=",measures,"keys=",keys, flush=True)
    if "--info" in sys.argv:
        return
    with tempfile.TemporaryDirectory(prefix="sp-piano-render-") as tmp:
        tmp = Path(tmp)
        sfont = tmp/"upright.sf2"
        extract_soundfont(HERE/"UprightPianoKW-SF2-20220221.7z",sfont)
        for name,(notes,(speed,stop,fade)) in scores.items():
            if len(sys.argv)>1 and name not in sys.argv[1:]:
                continue
            if stop is not None:
                notes=[(a,min(b,stop),p,v,c) for a,b,p,v,c in notes if a<stop-.001]
            score_end = (stop if stop is not None else max(x[1] for x in notes))*speed+.040
            end = score_end+1.8
            signal = play(sfont,notes,speed,end)
            # Use a short sine-gain start and a cosine end for soft looping.
            fade_start = end-fade
            samples = max(1,len(signal)-int(fade_start*SR))
            signal[:int(.08*SR)] *= np.sin(np.linspace(0,math.pi/2,int(.08*SR)))
            signal[-samples:] *= np.cos(np.linspace(0,math.pi/2,samples))**1.7
            rms = max(1e-8,float(np.sqrt(np.mean(signal**2))))
            peak = max(1e-8,float(np.max(np.abs(signal))))
            gain=10**(-27/20)/rms
            ceiling=10**(-11/20)
            if peak*gain>ceiling:
                # Soft-knee limit loud upright transients while keeping the
                # sparse Satie accompaniment at consistent perceived level.
                signal *= gain
                knee=.65*ceiling
                over=np.maximum(0,np.abs(signal)-knee)
                signal=np.sign(signal)*(np.minimum(np.abs(signal),knee)+(ceiling-knee)*np.tanh(over/(ceiling-knee)))
            else:
                signal *= gain
            wav = tmp/(name+".wav")
            with wave.open(str(wav),"wb") as out:
                out.setparams((1,2,SR,0,"NONE","not compressed"))
                out.writeframes(np.round(signal*32767).astype("<i2").tobytes())
            dst = HERE/(name+".mp3")
            subprocess.run(["ffmpeg","-nostdin","-v","error","-y","-i",str(wav),
                            "-codec:a","libmp3lame","-b:a","32k","-id3v2_version","0",str(dst)],check=True)
            print("wrote",dst.name,f"{end:.2f}s",dst.stat().st_size,"bytes",flush=True)

if __name__=="__main__":
    main()
