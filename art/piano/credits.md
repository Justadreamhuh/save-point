# SAVE POINT · 晚风港钢琴

These are new, locally rendered solo upright-piano performances from public-domain scores, not downloaded performances. The Mini Program includes only the three edited mono MP3 files; no soundfont or third-party recordings of these works are bundled.

| File | Composition | Source edition / MIDI | Render |
|---|---|---|---|
| `bach-1.mp3` | Johann Sebastian Bach, *The Well-Tempered Clavier*, Book I, Prelude No. 1 in C major, BWV 846 | [Mutopia-2011/09/12-5](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=5), Tobias Erbsland; public domain. [MIDI](https://www.mutopiaproject.org/ftp/BachJS/BWV846/wtk1-prelude1/wtk1-prelude1.mid) | Opening through the cadence in measure 19; 58.08 s. |
| `bach-2.mp3` | Johann Sebastian Bach, Little Prelude (Praeludium No. 2) in D minor, BWV 926 | [Mutopia-2009/02/22-69](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=69), Allen Garvin, from Bach-Gesellschaft; public domain. [MIDI](https://www.mutopiaproject.org/ftp/BachJS/BWV926/bach-praeludium-02/bach-praeludium-02.mid) | Full piece; 64.48 s. |
| `satie-1.mp3` | Erik Satie, *Gymnopédie No. 1* (1888) | [Mutopia-2014/12/14-37](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=37), Evin Robertson, from Dover Edition; public domain. [MIDI](https://www.mutopiaproject.org/ftp/SatieE/gymnopedie_1/gymnopedie_1.mid) | Opening through measure 16; 51.52 s. |

Piano voice: [FreePats Upright Piano KW](https://freepats.zenvoid.org/Piano/acoustic-grand-piano.html), version 2022-02-21. Kawai upright piano samples recorded by Gonzalo and Roberto; piano courtesy of Inma Martínez de Miguel. [Creative Commons CC0 1.0 public domain dedication](https://creativecommons.org/publicdomain/zero/1.0/). [Exact SF2 archive](https://freepats.zenvoid.org/Piano/UprightPianoKW/UprightPianoKW-SF2-20220221.7z).

The work-specific MIDI source licenses are listed on the pages above; see [Mutopia's license guide](https://www.mutopiaproject.org/legal.html). The source music and sample sets are credited separately from this render. These piano performances are distributed under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

## Reproduce

Place the three MIDI links above beside `render-piano.py` as `bach-1.mid`, `bach-2.mid`, and `satie-1.mid`, plus the named FreePats archive. Run `python3 render-piano.py` on a machine with NumPy, libarchive 13, FluidSynth 3 and FFmpeg with libmp3lame. The Python renderer handles excerpt boundaries, performance dynamics, fades, gain and encoding. Output: 24 kHz mono MP3 at 32 kb/s. The renderer reads local files only.

SHA-256 of the input files:
```text
874e07d0479542971bfceaf420d6117da8d602d89d26eea4610e7dd1ef58bf26  bach-1.mid
f054a135b9ca9925938c5c46606e56b8adeffcd88b60094995c7823304435b15  bach-2.mid
09ce7337b4bf42ba12e1aa64b4c7dc7fcfa6455f1070cb12f8880a755df97384  satie-1.mid
17c084c6e4205233dc49b34e4bc44a9b2d7c7a2c02b04729ecda77079b07c826  UprightPianoKW-SF2-20220221.7z
```
