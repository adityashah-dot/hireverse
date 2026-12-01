# HireVerse voiceover: ElevenLabs pack (budget: 10,000 credits)

ElevenLabs text-to-speech charges by **characters**. On most models 1 character costs about 1 credit,
and the cheaper "Flash/Turbo" models cost less. **Always check the credit estimate shown next to
Generate before you click**, because model prices change.

## Credit plan (about 2,500 of your 10,000 credits)

| Step | What | Model | ~Credits |
|---|---|---|---|
| 1 | Audition 5–6 voices on **one short line** (scene 02, 80 chars) | Flash / Turbo (cheap) | ~250–500 |
| 2 | Generate the **final 90-second voiceover**, scene by scene (1,232 chars) | Multilingual v2 (best quality) | ~1,250 |
| 3 | Redo only the 2–3 scenes you don't like | Multilingual v2 | ~500 |
| 4 | 30-second social reel voiceover (below, 355 chars) | Multilingual v2 | ~360 |
| | **Spare for later** (a Hindi or Hinglish version, an ad cut) | | **~7,000+** |

**Rules that save credits**
- Generate **one scene at a time**, never the whole script. If one sentence sounds wrong, you pay to redo that scene only.
- Pick the voice with the cheap model first. Switch to the quality model only for final takes.
- Don't use ElevenLabs for background music or sound effects; that burns credits fast. Use free
  music from the YouTube Audio Library or Pixabay Music.
- Download every good take immediately as **MP3 44.1 kHz 192 kbps** (or WAV if your plan has it).

## Voice and settings

- **Voice Library filters:** Language English · Accent **Indian** · Use case Narration / Advertisement ·
  Age Young or Middle-aged. Pick a warm, confident, clear voice, the kind you'd trust explaining software.
  Not a radio-announcer voice.
- **Audition line** (scene 02): *"This is HireVerse. It turns a pile of applicants into a shortlist you can trust."*
- **Settings for the final takes:**
  - Model: **Eleven Multilingual v2**
  - Stability: **50%** (higher = flatter, lower = more emotional and less predictable)
  - Similarity: **75%**
  - Style exaggeration: **0–10%** (higher costs nothing extra, but sounds salesy)
  - Speaker boost: **On**
  - Speed: **1.0** (0.95 if it feels rushed)
- Keep the same voice and settings for every scene, or the video will sound stitched together.

## Final script: paste ONE block per generation

Line breaks inside a block become natural pauses. Don't add extra symbols; they cost characters.

**01 · Hook (161 chars, 0–10s)**
```
You posted one job. Five hundred people applied. Half the resumes sound like AI wrote them. And when you test someone online, how do you know it was really them?
```

**02 · Intro (80 chars, 10–14s)**
```
This is HireVerse. It turns a pile of applicants into a shortlist you can trust.
```

**03 · Create job + careers page (97 chars, 14–22s)**
```
Create a job in a minute, then share your own careers page. Every application lands in one place.
```

**04 · AI screening (158 chars, 22–33s)**
```
HireVerse reads every resume for you. It pulls out skills and experience, and shows how well each person fits the role, including the skills they are missing.
```

**05 · Proctored test (169 chars, 33–45s)**
```
Send your best matches a skills test written for this exact job. Each link works once, then expires. If a candidate switches tabs or tries to copy, HireVerse records it.
```

**06 · AI voice interview (183 chars, 45–58s)**
```
Next, an AI voice interview they can take at any time. They answer out loud. The questions adapt to how they are doing. And you get the full transcript, with a score for every answer.
```

**07 · Shortlist + integrity (264 chars, 58–78s)**
```
Then you get your shortlist. Ranked by resume match, test score and interview score, with an integrity report on every candidate. A second person on camera. Someone looking away. Repeated tab switching. You see what happened, and when. The decision stays with you.
```

**08 · Call to action (120 chars, 78–88s)**
```
Stop guessing who is real. HireVerse is free during early access. Start free today, and screen your next job in minutes.
```

Total: **1,232 characters ≈ 88 seconds.** With about 2 seconds of logo intro and outro, the video lands at ~95 seconds.

## 30-second reel / ad voiceover (355 chars)

For Instagram Reels, YouTube Shorts and LinkedIn video. Generate it as one block.
```
Five hundred applicants. Half the resumes written by AI. And no way to know who really took your test.
HireVerse fixes that. It reads every resume, runs a proctored skills test and an AI voice interview, then gives you a ranked shortlist with an integrity report on every candidate.
Only meet the people worth meeting. HireVerse. Free during early access.
```

## Putting it together (best result for the least effort)

1. Record the screens using the shot list in `docs/demo-video-prompt.md` (1920×1080).
2. Import the screen recordings and the 8 voice files into **Clueso**, **Descript** or **CapCut** (free).
   Line each scene's video up to its voice file.
3. Add zoom-ins on what's being described, captions (auto-generated, then fix "HireVerse" spelling),
   and soft background music at **-20 to -25 dB** so it never competes with the voice.
4. Open with `public/brand/og-image.png` for 2 seconds and end on `public/brand/logo-mark.png` with the tagline.
5. Export **1080p MP4**, upload to YouTube as **Unlisted**, and set `NEXT_PUBLIC_DEMO_VIDEO_URL`
   in `.env` to the link. The **Watch demo** button on the website will play it.
6. Use `public/brand/youtube-thumbnail.png` as the YouTube thumbnail.
