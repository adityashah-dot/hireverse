# HireVerse demo video: prompt kit

A product demo must show the **real app**. AI video generators (Sora, Veo, Runway) invent UIs that
don't match yours, so use them only for the intro and outro. Build the middle from real screen recordings.

**Recommended tools**
- **Easiest:** record the screens with Loom or OBS, then upload to **Clueso** or **Descript**. They add
  an AI voiceover from the script below, zoom-ins, and captions.
- **With a presenter:** **HeyGen** or **Synthesia** AI avatar for the intro and outro, with your recordings in between.
- **Optional cinematic opener:** Runway / Veo / Sora with the "Scene 1 b-roll" prompt below.

When it's done, upload it (YouTube "Unlisted" is fine) and set
`NEXT_PUBLIC_DEMO_VIDEO_URL=<link>` in `.env`. The landing page's **Watch demo** button will play it.

---

## 1. Master prompt (paste into Clueso / Descript / HeyGen / Synthesia, or ChatGPT to refine)

```
Create a 90–120 second product demo video for HireVerse, an AI hiring platform for recruitment
agencies and high-volume hiring teams in India.

Core message: "From 500 applicants to a shortlist you can trust." HireVerse reads every resume,
runs a proctored skills test and an AI voice interview, then ranks candidates with an integrity
report on each one, so recruiters only meet people worth meeting.

Audience: recruiters and agency owners who are drowning in applications, many AI-written, and who
worry about candidates cheating in online tests and interviews.

Tone: confident, clear, practical. Friendly professional English with a neutral Indian accent.
No hype words ("revolutionary", "game-changing"). Short sentences. Speak to "you".

Visual style: clean SaaS demo. Dark UI with an emerald-green accent (#10b981). Smooth zoom-ins on
the part of the screen being discussed, a subtle cursor highlight, captions on screen, a soft
modern background music bed at low volume. 16:9, 1080p.

Structure (use my screen recordings for scenes 2–7):
1. Hook (0–10s): the problem: hundreds of applicants, AI-written resumes, candidates who cheat.
2. Create a job and share the careers page link (10–25s).
3. Applicants arrive; AI parses resumes and shows skill-match % (25–40s).
4. Send a proctored skills test; show the candidate view and the tab-switch counter (40–60s).
5. AI voice interview: candidate answers out loud; transcript and per-answer scores (60–80s).
6. The ranked shortlist with the integrity report: tab switches, second person on camera,
   looking away (80–100s).
7. Call to action (100–115s): "Start free at HireVerse. Free during early access."

Do not show or mention fake customer logos, fake statistics, or pricing numbers.
End on the HireVerse logo with the line "AI-verified shortlists for recruiters."
```

---

## 2. Voiceover script (about 260 words, roughly 105 seconds)

> **[Hook]** You posted one job and got five hundred applications. Half of them read like they were
> written by AI. And when you finally test someone, how do you know it was really them?
>
> **[Intro]** This is HireVerse. It turns a pile of applicants into a shortlist you can trust.
>
> **[Job + careers page]** Create a job in under a minute, then share your own careers page link.
> Every application lands in one pipeline.
>
> **[AI screening]** HireVerse reads every resume for you. It pulls out skills and experience and
> shows how well each candidate matches the role, including which skills are missing.
>
> **[Skills test]** Send your top matches a skills test written for this exact job. Each link works
> once and expires. If a candidate switches tabs or tries to copy, it's recorded.
>
> **[AI interview]** Next, an AI voice interview the candidate can take any time. They answer out
> loud, the questions adapt to how they're doing, and you get the full transcript with a score for
> every answer.
>
> **[Shortlist + integrity]** Then you get the shortlist: ranked by resume match, test score and
> interview score, with an integrity report on every candidate. A second person on camera, someone
> looking away, repeated tab switching. You see what happened and when. The decision stays with you.
>
> **[CTA]** Stop guessing who's real. HireVerse is free during early access. Start free today and
> screen your next job's applicants in minutes.

---

## 3. Shot list: what to screen-record (use demo data; never real candidates)

| # | Screen | What to do on camera |
|---|---|---|
| 1 | Landing page `/` | Slow scroll from the hero to the shortlist preview |
| 2 | `/jobs` → **Create Job** | Fill in "Senior React Developer", publish, click **Copy careers link** |
| 3 | `/careers/<your-company>` | Show the branded page, click the job, fill the apply form, upload a resume |
| 4 | `/candidates` → a candidate | Show the AI summary, skill-match %, matching and missing skills |
| 5 | `/assessments` or Send links | Send a test. Then in a second browser, take it as the candidate and switch tabs once |
| 6 | `/interviews` → schedule AI voice interview | Then as the candidate, answer two questions out loud on camera |
| 7 | Candidate detail / pipeline | Show scores, transcript, tab-switch count and webcam flags; drag to **Shortlisted** |
| 8 | Landing page CTA | End on **Start free** |

Before recording, create 6–10 demo candidates with Indian names and realistic resumes, so the
pipeline doesn't look empty. Hide your browser bookmarks bar and use 1920×1080 at 125% zoom.

---

## 4. Optional AI b-roll prompts (Runway / Veo / Sora, 5–8s each)

**Scene 1 (hook):**
```
Cinematic close-up of a recruiter at a desk in a modern Bengaluru office at dusk, laptop screen
glowing with an overwhelming stack of resumes, notifications piling up, shallow depth of field,
cool blue light with emerald green accents, slow push-in, realistic, 16:9.
```

**Scene 7 (resolution):**
```
The same recruiter, relaxed, looking at a clean shortlist of four candidate cards with green
check marks on the laptop screen, warm morning light, gentle smile, slow dolly out, realistic,
16:9.
```

**Logo outro:**
```
Minimal animated logo reveal: a rounded emerald-green square with a white clipboard check icon,
the word "HireVerse" fades in beside it, then the tagline "AI-verified shortlists for
recruiters", dark charcoal background, subtle particle glow, 4 seconds.
```

---

## 5. ElevenLabs Video (Seedance 2.5): only 2 generations, use them like this

**Settings for both clips:** Video tab · Seedance 2.5 · **16:9** · **720p** (or 1080p if it costs the same) ·
**5s** · Audio **Off** (your voiceover is separate; generated audio clashes with it) · Outputs **1** ·
Enhance (magic wand) **Off** (otherwise your prompt gets rewritten).

### Clip 1: Hook / problem (text only, no frames)
Place it at 0–5s, under voiceover scene 01.
```
Cinematic shot in a modern Indian office at dusk. Hundreds of paper resumes swirl in the air above
a recruiter's desk like a storm, then get pulled into a single glowing emerald-green beam of light
and transform into four clean floating cards with small green check marks that settle neatly in
front of the laptop. The recruiter, a young Indian woman in smart casual clothes, leans back and
exhales, relieved. Dark charcoal and emerald green colour palette, soft volumetric light, shallow
depth of field, slow smooth camera push-in, photorealistic, premium tech commercial. No text, no
logos, no words on screens.
```

### Clip 2: Logo outro (Start frame + End frame)
- **Start frame:** `public/brand/video-outro-start.png`
- **End frame:** `public/brand/video-outro-end.png`
Place it at the very end, after voiceover scene 08.
```
Elegant brand reveal. Starting from a dark charcoal background with a faint emerald grid, soft
emerald-green light particles drift in from the edges and gather in the centre, forming a gentle
glow. The glow resolves smoothly into the final logo and tagline exactly as shown in the end frame.
Calm, premium, minimal motion, steady locked-off camera, no extra text, no distortion of the logo.
```
If the logo looks slightly warped in the last frames, cut the clip 0.5s early in your editor
and hold `video-outro-end.png` as a still image for 2 seconds instead.
