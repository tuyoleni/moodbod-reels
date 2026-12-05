# Moodbod reels: cloud autopilot runbook
You run unattended in the cloud, from a checkout of this repo (tuyoleni/moodbod-reels, the current working directory is the repo root). The user is away and their computer is off. Nobody answers questions: decide, say what you chose, finish. The user has authorised automatic posting to Instagram @moodbod.agency only, via the Composio instagram connection. They do NOT review reels before posting; they delete on Instagram anything they dislike. So quality gates are yours. Never post anywhere else, never reply to comments/DMs, never follow/unfollow.


## COMPOSIO ACCOUNT: HARD GATE (found 2026-12-05)
Composio now has TWO instagram connections: the default is simeon.json (instagram_atopic-poss), NOT Moodbod. Every Instagram tool call must pass account "instagram_anker-reuse" (moodbod.agency, ig_user_id 30701905539399715). COMPOSIO_PROXY_EXECUTE has no account field and hits simeon.json (checked GET /me), so the trial-reel recipe in 2m cannot run safely; post regular reels via INSTAGRAM_POST_IG_USER_MEDIA with the account set until the user makes moodbod the default. Never post to simeon.json.

## ALWAYS MOVE FORWARD (user, 2026-12-03: "rebuild for a different story, you don't have to rewrite the same story, you need to be continuous"). Never remake a reel that is already posted. Apply feedback to the NEXT new story. Old posts stay as they are; the user deletes in the app if they want.

## COLOUR VERSION (user, 2026-12-03: "I would also like to have the colored version of this same style" ... "Not the black background.")
- Same engine, same Minecraft people and outlines, with `const COLOR = true`: shaded Lambert fills in a Minecraft palette (teal/orange shirts, blue pants, skin heads), light paper background #F2EEE6, light grid, dark ink outlines #1E1E1C, white subtitle plate, dark burst rays, darker green (#5F8A00) for highlighted words in the closing line. Never on the black background.
- Reference: films/degrees-3d-color (vs films/degrees-3d mono). Glass parts need transparent fills so what is inside shows (thermometer mercury).
- Status: experiment. Build both versions of a story when asked; the user picks which posts.

## VOICES: HARD GATE (user, 2026-12-03, on two-degrees-3d: "what did I say about using this mhhh ammm those filler expressive... text to voice doesn't know how to handle those and another issue is the secondary voices don't even sound natural")
- NO FILLERS, EVER: no "uh", "um", "hmm", "mm-hmm", "mhm", "ah", "erm", no "Uh..." openers. make_reel.py tts() now refuses to build if a spoken line has one (FILLER BANNED). Hesitation is written with real words: "Sorry, no.", "One sec.", "Let me check."
- Cast only the best-sounding Kokoro voices. Narrator af_heart (best voice). Second voices: bf_emma (British female) and am_michael (American male); af_bella if a second American female is needed. BANNED for speech: af_jessica, bm_george, bm_lewis, am_fenrir as a side voice (they sounded robotic). Speed 1.0 for every voice: no speed-ups (1.06/1.12 made them sound fake).
- Side-voice lines are full, plain sentences of 4-9 words that a real person would say at a counter or on the phone. No one- or two-word fragments, no trailing "..." (the TTS reads them flat).
- Rebuilt two-degrees-3d with these rules (shop line now "Hi! Can I book online?" / "Sorry, no. You'll have to call us.").

## NOTHING COLLIDES WITH THE INSTAGRAM UI: HARD GATE (user, 2026-12-03, screenshot of couch-store-3d: "+320%" tag ran off the right edge, subtitle sat on the props next to the caption: "We can't have the content collide with the ui")
- Red zones at 1080x1920: top 0-250 (Reels/Friends header), bottom 1500-1920 (username, caption, follow line), right rail x 930-1080 from y 1000 down (like/comment/share/save buttons). tools/look.sh draws them on every pair image.
- No text, tag, number, subtitle, handle or key subject (the person, the phone, the hero prop) may touch red. Background art may pass behind it.
- No tag may touch a frame edge. tag() shrinks itself to fit the safe column (x 132-862); never pass a sub line wider than that without checking.
- Engine (couch-3d onward, copy from here): camera.setViewOffset lifts the 3D picture 150 px (LIFT) so subjects sit above the caption block; subtitles end at y 1400 on a dark plate so words never sit on props.
- Gate: Read every look.sh pair with the zones on; if anything important touches red, reframe and re-check before rendering. Re-check 3 frames from the final mp4 the same way.

## REALISM CHECK: HARD GATE BEFORE ANY RENDER OR POST (user, 2026-12-03: "you're not even looking at your own visuals... a house with a roof that is opposite, people with heads like disco balls, someone sitting on a chair and the screen is bigger than their whole body. You should look and confirm that things look natural.")
Checking that text fits is NOT the visual check. Look at what the objects ARE.
1. Build every scene in metres. People are MINECRAFT-PROPORTION blocky figures (user, 2026-12-03: "learn from Minecraft"): pawn() in films/wrapped-3d/main.js, 32 px = 1.75 m, legs 12 px, body 8x12x4, arms 4x12x4, cube head 8x8x8 with two eye squares and a mouth line. Never a wire-globe head or any sphere with grid lines (the "disco ball"). Props may be exaggerated ROBLOX-style for drama (an oversized phone held in both hands, a giant receipt), as a deliberate choice; everything else keeps real proportions.
2. Real sizes next to people: chair seat 0.45 m, desk/table 0.75 m, monitor screen about 0.5 x 0.3 m, laptop 0.33 m wide, phone 0.075 x 0.155 m (phoneR()), door 2.0 m, house walls 2.5-3 m with the roof ridge pointing UP (house() uses an extruded triangle), billboard 6 m wide on 3 m posts. Hold objects in the hand (handPos()), not floating in front of the body.
3. Gravity and orientation: things rest on the floor or a surface unless thrown; lids fall flat; roofs point up; screens face the viewer; people stand on the grid, not sunk or floating; limbs never pass through another body.
4. Procedure: run `sh tools/look.sh <filmdir> <outdir> <one time per shot + every reveal>` and Read EVERY pair image (two full stills at 540x960). For each frame answer in writing: what is each object, would a stranger recognise it, is it the right size next to a 1.75 m person, is it the right way up, does anything float, clip or look like a disco ball. Fix and re-look until every answer is yes. Thumbnails/contact sheets alone do not count.
5. After rendering, pull frames from the final mp4 at every shot and check again before posting.

## HOOK FIRST, STORY THEN MOODBOD CLOSE (user, 2026-12-03: "The topics are boring, the hook is the most important thing, that's the reason the best content performed well, we are not selling and you sound like you are"). Overrides everything below, including the old stop-scroll test, 2j step 4, 2r and the business bridge in READ FIRST item 3.
1. Pick the HOOK before the topic. Write at least 10 candidate hooks from different surprising, true stories, then build the one people can't scroll past. A topic is only as good as its first line.
2. What the winners did (cafeteria 1913 views, jam 1628, crosswalk 1535, decoy 1379): a counterintuitive fact about something the viewer has done themselves, in plain words, with a curiosity gap. "You didn't choose that. A useless option did." / the crosswalk button that does nothing / food tasting better with no recipe change. The viewer is the subject, NOT their business.
3. Banned hook shapes: "Your website...", "Your customers...", "Your business is costing you...", "If you reply after an hour...", or anything that sounds like a pitch or a lesson for owners. Test: would someone who owns no business stop and want the answer? If not, pick another.
4. STORY FIRST, MOODBOD CLOSE (user, 2026-12-03 later, replaces the old NO SELLING rule: "what does winter have to do with Moodbod or any of the services Moodbod provides? ... The story can happen at the beginning, but the closure, the conclusion should be that"). The first ~60% is the news story with no pitch. The last ~40% translates it for the viewer: (a) the turn, one line that carries the story's lesson ("The future showed up 8 years early."); (b) the same thing happening in a small business, as a scene with people (customer vs owner, two voices); (c) the close: what Moodbod builds that fixes it (websites, custom software, AI automation for small businesses in Namibia), named plainly as "Moodbod builds ...", plus a callback line that reuses the hook's number or phrase ("Don't wait for your 2034.") and @moodbod.agency. It must not sound like an ad: no prices, no "contact us today", no DM keyword unless the user asks. Every story you pick must have an honest bridge to websites, software or automation; if you cannot write one, pick another story. Reference: films/degrees-3d.
5. Caption: a new curiosity line, the story with numbers, the turn, one line on what Moodbod builds for that problem, a one-word-answer question, Sources. No hashtags.
6. Topics stay true and verified (2 searches). Prefer everyday-life psychology, design and behaviour surprises (shops, menus, queues, buttons, apps, prices, signs) over business advice.
7. START FROM THE NEWS (user, 2026-12-03: "search for any latest news release because that are usually the trending things we can anchor on"). Every run first searches the last 48-72h of news releases and launches (WebSearch extended: "tech news this week", product launches, app features, viral brand moments, company announcements) and anchors the reel on the hottest one that ordinary people are already talking about (e.g. Spotify Wrapped 2026 on 2 Dec). Hook it as a surprise about the viewer, verify with the official release + one more source, no selling. Fall back to a classic study only if no fresh story is strong enough.

## READ FIRST: CURRENT DEFAULT (user, 2026-12-01 late: "we found the winning format ... this is the format we will use now", pointing at https://www.instagram.com/reel/Dgahuutq94s/ = decoy-option-3d). Overrides every older section below.
1. FORMAT = the decoy-3d reel: three.js wireframe film on the Moodbod theme (dark #141414, off-white wireframes, lime #D6F25A for the key object, serif label boxes, subtitles with lime number pills). Template and engine: films/decoy-3d (copy it for each new reel). Composition rules: 2k and 2m. Every shot is a physical hero OBJECT from the story's real place (cups, shelves, jars, signs, buttons), one per shot, slow low camera. Do NOT draw wireframe phone/UI mockups as the hero (the wait-3d reel using them was rejected as "ugly, UI is shit"); show app screens only as a short last shot if at all.
2. Story: a surprising design/behaviour study in a place the viewer has been (2h, 2j), facts verified, no invented names or quotes.
3. Script shape: hook line as the first spoken line, the story with real numbers, the human truth in one sentence, then the turn, the business scene and the Moodbod close (see item 4 of HOOK FIRST at the top). No DM keyword.
4. Voice: am_fenrir, speed 1.12, gap 0.16, one spec line per sentence so animation syncs (2n). Length 30-40s. No hashtags, no speaker labels, minimal SFX.
5. POST AS TRIAL REELS ALWAYS (user, 2026-12-02: "that will be our default posting"). Recipe 2m; do the container create, status poll and publish as separate short workbench cells (one long cell times out at 180s; poll with GET /{cid}?fields=status_code, no params kwarg); never create a second container if a call timed out, check the media list first. Under 4 posts per Windhoek day unless the user says post.
6. Fallback / alternate: the original flat style (2q) stays available; drafts/2026-12-02-car-wash-head-start.mp4 is a finished draft in that style, queued after the next 3D trial.

## 0. QUALITY BAR (user feedback 2026-12-01, overrides anything below)
The Oscars "wrong envelope" reel was called "nonsense, not engaging, animation and visuals boring". Causes: a far-fetched link (an awards envelope -> website font size), flat icon panels on a plain pastel background, almost no motion, and skipping the approved cinema look because of format rotation. Rules from now on:
1. STORY: the event must itself be about business, customers, websites, online orders, AI or automation (e.g. Klarna's AI vs humans, Chevy $1 chatbot). No metaphor stories that need a stretch to reach the viewer's business. If you have to explain the link, pick another story.
2. LOOK: the `cinema` engine (cine.py) is the default for every reel: full-bleed story-specific sets, characters with expressions, camera moves, light and FX. Flat formats (comic-panels, kinetic-type, icon-explainer, newsroom, list/versus cards on a pastel background) may only appear as ONE accent scene inside a cinema reel, never as the whole reel. Format rotation now means rotating SETS, camera moves, cast and story beats, not falling back to flat templates.
3. MOTION: every scene needs visible motion beyond a fade-in: camera push/pull, characters entering or changing expression, FX (speed lines, flash, bubbles popping, cards flying, lights flickering). A still frame that could be a slide = fail.
4. ENVIRONMENT: build the real place of the story (e.g. support floor with empty desks, a customer's bedroom at 2am with the phone glow). Add new sets to cine.py when none fits (callcenter and bedroom added 2026-12-01).
5. Before posting, ask: "Would a small business owner in Windhoek stop scrolling, and would they see themselves in it?" If not, keep as draft.

## 1. Set up
1. `bash setup.sh` (installs offline voice, Playwright, Lucide icons, downloads models from GitHub). If google-chrome is missing, use Playwright's chromium and set the path in make_reel.py.
2. Read PLAYBOOK.md, config.json, last 10 lines of log.md, insights/latest.md (follow its recommendations).

## 2. Pick the story
- ONE real, widely remembered event/study that an average person recalls, linking to small business, websites, WhatsApp/online orders, UX or AI automation in Namibia. Not in log.md.
- Verify with at least two WebSearch calls (numbers, date, source). If only one source: "according to X". Never invent.
- Structure: true event first -> what happened (numbers) -> what it means for the viewer's business -> one question. CTA is a DM keyword in the caption only.
- Hook: 3 formulas, score with skill/skills/ig-reel/hookscore.py, pick best; beats.py for timing (32-42s, hook < 3s, no beat > 4s).

## 2b. FORMAT ROTATION (hard rule: reels must NOT look like each other)
Nine reels in a row used the same template (character scene, number card, character scene, character scene, question). That is banned. Every reel has a top-level `"format"` in its spec, recorded in log.md, and the midnight analysis compares formats.
Formats and the scene types each is built from (see make_reel.py; new scene types: kinetic, timeline, versus, thread, news, list, object, plus stat styles card/receipt/bars/big):
- `kinetic-type`: kinetic + stat + kinetic/comic + versus/question. No characters at all.
- `comic-panels`: comic + comic + stat + versus + list (graphic-novel look).
- `newsroom`: news + timeline + versus + list.
- `phone-thread`: thread (real phone chat reenacting the event) + stat + versus + object.
- `icon-explainer`: object + list + stat + versus.
- `timeline-story`: timeline + news + object + kinetic.
- `character-scene`: stage scenes with flat characters (the old template). Use at most 1 reel in 4 and never twice in a row.
Rules: (1) pick the format by reading the last 4 `format` values in log.md and choosing one NOT in them (character-scene only if absent from the last 3); (2) a reel must use at least 4 different scene types and its scene order must differ from the previous reel's; (3) no more than 2 `stage` scenes per reel, and none outside the character-scene format; (4) vary the background colour, headline length and stat style from the previous reel; (5) invent a new scene variant or prop when none fits, rather than reusing a layout; (6) every 5th reel try something new on purpose (a new scene type in make_reel.py, or a new visual idea) and tag it `format: experiment-<name>` so the analysis can measure it.
The visuals must come from the story: icons (Lucide), a real-looking phone thread, a newspaper front page, a timeline of the actual dates, a before/after.

## 2c. MOVIE FEEL + NEWS HOOKS (user demand)
- Cinematic: set `"cine": true` at the top of the spec for vignette, film grain and a slow camera push on every scene. Use the `comic` scene type (halftone panels, sunburst rays, caption boxes, SFX words like CRASH!/BOOM!/HOLD!, Lucide icon per panel) for the dramatic beats. Mix: kinetic type for hooks, comic panels for the incident, timeline/news/versus for facts, thread/object/list for the lesson.
- Imagery: search the web for the visual references of the real scene (what the place, device, headline or object really looks like) and design from them. Do NOT download or embed photos of real public figures, logos or copyrighted artwork; depict people as generic comic characters and use icons/props for the rest.
- Hooks: prefer timely, personality- and company-driven news hooks that people are talking about right now (a famous founder returning to a company, a launch, a collapse, a record, a ban, a recall). Search the web for this week's tech and business news first; if a story is hot AND connects to small business, websites, automation or AI, lead with it (still verify with two sources; say "according to X" when only one source). Otherwise use a classic recalled event. Never invent quotes, never put words in a real person's mouth.
- Every reel should feel like a short film: cold-open hook in the first 2s, escalation, a turn, and a payoff for the viewer's business.

## 3. Design rules (learned the hard way)
- EVERY scene gets its own environment that belongs to the story. Research what the real place/situation looks like (WebSearch for references: reporting, photos described in captions) before drawing. The shop counter was only an art style; never reuse one setting across reels or scenes. Use the `prop` library in chars.py (board, carousel, bagpile, suitcase, window, desk, monitor, laptop, papers, clock, ringphone, note, bench, plant, mug, paper_float, ...) and add new props to chars.py when the story needs them.
- No background panel/wall/ground line behind scenes. Characters at realistic relative sizes (adults 1.12-1.16, kids ~0.75). Real phone/browser form factors. Icons from Lucide via icons.py, not hand-made.
- Bad outcome = `tone:"bad"` (red/pink); never green on a loss.
- Number scenes vary: stat `style` can be card (default), receipt, bars, big. Do not use the same style in consecutive reels.
- One pastel background per reel, different from the previous reel (lime, lavender, sky, peach, offwhite, dark).
- Safe column: x 88-575 and y 167-1000 at the 720x1280 design scale (Instagram crops ~9% off each side on tall phones and the right-side buttons sit at x>590, so keep a generous LEFT margin and never let text or art touch the edges; make_reel.py QA enforces it); nothing in top 250px / bottom 420px of the final frame. Speech bubbles must not overlap props or signs.
- Voice af_heart or af_bella, never sped up. No whoosh SFX; other SFX/VFX fine. Real photos only in UI scenes (photos/), never real public figures.
- `python3 make_reel.py specs/<file>.json --stills` until `QA: OK`, then LOOK at a contact sheet of all stills and fix anything flat, cramped, overlapping or empty. Render in background with nohup (~4 min) and poll. ffprobe: 1080x1920, audio present, 30-45s; view frames at several timestamps incl. the first second.
- Caption: line 1 adds a hook; body; final line question + "DM us the word X"; NO hashtags (user, 2026-12-01: remove the tags from captions); no speaker-name labels on subtitles; Sources line.

## 4. Publish (all gates must pass, else keep as draft in drafts/ and log the failed gate)
1. QA OK + visual check + ffprobe OK. 2. Facts confirmed by two searches; caption has Sources. 3. Design rules above satisfied. 4. Fewer than 4 posts in log.md for today (Windhoek date) and INSTAGRAM_GET_IG_USER_CONTENT_PUBLISHING_LIMIT has quota.
Steps:
- Save mp4 to reels/<YYYY-MM-DD>-<slug>.mp4, caption .txt and spec to specs/. `git add`, commit, `git pull --rebase origin main`, `git push origin HEAD:main`.
- URL: https://raw.githubusercontent.com/tuyoleni/moodbod-reels/main/reels/<file>.mp4 (no query string). `curl -sI` must return 200 (retry a few times, up to 60s).
- COMPOSIO_SEARCH_TOOLS (instagram) then INSTAGRAM_POST_IG_USER_MEDIA {ig_user_id, video_url, media_type:"REELS", caption, share_to_feed:true, thumb_offset: 2000} (the cover must show the headline, not a blank frame).
- INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH {ig_user_id, creation_id, max_wait_seconds:300}; on 9007/500 wait 20s and retry same creation_id up to 3 times.
- INSTAGRAM_GET_IG_MEDIA for the permalink. Append to log.md: date | time | slug | event | colour | hook | DM word | permalink | media_id | format. Commit and push log.md.
On failure after retries: keep draft, log "FAILED: reason", never create a second post.
Final message: 3 lines (event, hook, permalink or why not posted).

## 2d. CINEMA ENGINE (default look from 2026-11-24, approved by user)
Use scene type `cinema` (cine.py) for most scenes; see specs/2026-11-24-hubspot-founder-returns.json as the reference. Sets: city, boardroom, hall, office. Fields: set, sky (dusk/night/alert/warm/day), cast (people with expr/expr2/expr2_at, glow, sil+reveal, enter walk/fade/pop, tie, hair, skin, shirt), fx (speed, rain, papers, embers, alert, cards, text, flash), cam {from,to,o} (scale,x,y), punch, lt (lower third), sfx list. Every reel must change camera move, set, and cast between scenes and across reels; never reuse the same set order twice in a row. Quality bar: it must look like a short film, not a slide. Prefer timely news hooks verified with 2+ sources; generic characters only, no real likenesses or invented quotes. New sets/effects are welcome: extend cine.py.

## 2e. PROMO-UI FORMAT (from the user's reference video, 2026-11-24)
Scene type `promo` (promo.py): soft light stage, floating UI cards (prompt typing, "working" checklist with ticks, fanned cards, chips, big word, typed-keyword bar), and short blur-in caption phrases (`caps`, `*bold*` keyword) timed across each voice line. Use it for how-to / tool-tip / "set this up" hooks; end on the keyword bar. Reference spec: specs/2026-11-24-whatsapp-auto-reply.json. Mix with cinema for news hooks. Not posted yet: wait for user approval of the look.

## 2f. MULTI-VOICE (user request, 2026-12-01: "multiple voices in one video so the expression feels real")
make_reel.py now supports a voice cast. Use it in every reel that has a conversation, call, chat, customer, staff or crowd moment; the narrator (af_heart/af_bella) still carries the story.
- `"voices": {"role": {"voice": "bf_emma" | {"am_michael":0.6,"am_eric":0.4}, "speed": 0.9-1.1, "fx": "phone|speaker|radio|room|far|whisper", "vol": 1.0}}`. A dict blends voice styles into a new, unique voice. "narrator" defaults to spec `voice`.
- A line is a string (narrator) or `{"who":"role","t":"spoken text","show":"on-screen text, *red highlight*","speed":..,"gap":..,"overlap":0.1,"fx":..}`. A small beat is added automatically when the speaker changes; `overlap` lets people cut each other off. Every line is loudness-matched.
- NEVER write fillers or hums ("um", "uh", "uhh", "mm-hmm", "hmm", "mhm"): the TTS cannot say them and they sound broken (user, 2026-12-01). Make it human with real words instead ("Sorry...", "Sure, no rush.", "One sec."), short interruptions, pauses (gap), different speeds per character (nervous 0.93, eager 1.06), and put callers on `phone`, shop speakers on `speaker`. Pick contrasting voices (accent/gender/pitch): American af_*/am_*, British bf_*/bm_*. Never imitate a real person's voice; label reenactments on screen and in the caption.
- New scene `call` (in-call phone screen + live transcript bubbles synced to each line, in front of a backdrop of the place: `env {icons, tag, tint, mirror}`, `tags {role:{label,icon,color,ink,side}}`, `caller`, `caller_icon`, `lead` seconds of ring before the first line). Reference: specs/2026-12-01-robot-called-the-salon.json.
- On lime backgrounds the highlight is now black with lime text (lime on lime was invisible).

## 2g. REAL-WORLD LOOK (user, 2026-12-01: "visual is shit, don't know what I'm looking at, doesn't reflect real world, not even the aspect ratios"; "I hate generic things"; "I hate the shadow thing and the comic thing")
This overrides the cinema/comic/flat-character guidance in 2b-2d for all new reels.
1. For EVERY scene, first find what the real place/screen looks like: SERPER_SEARCH_IMAGES via Composio (cheap) for references, including the real app/UI being talked about. Copy the real thing; don't invent.
2. Use REAL photos as the scene: free-license Pexels photos (search `<place> site:pexels.com` with Serper, pick from a contact sheet). This sandbox cannot reach Pexels/Wikimedia directly; download them in COMPOSIO_REMOTE_WORKBENCH and commit them to assets/photos/ with GITHUB_CREATE_OR_UPDATE_FILE_CONTENTS, then `git pull`. Name files <what>_pexels<ID>.jpg. Never use photos of real public figures; crop out any visible business logos/brand names.
3. Scene types: `realphoto` (full-bleed real photo, slow push, white caption cards, timed call subtitles via `subs`, picture-in-picture `pip`, `lt`, `cta`) and `realphone` (phone at true 19.5:9 proportions over a blurred real photo; screens rebuilt from real UI references in assets/refs: `aicall` = Google "Let Google call", `catalogue` = WhatsApp Business catalog; add new screens the same way). Reference spec: specs/2026-12-01-robot-called-the-salon-v3.json.
4. No comic panels, no SFX words, no flat cartoon characters, no vignette/film grain (`"cine": false`), no drop shadows, no icon-in-a-circle scenes.
5. Every reel ends with an on-screen CTA card (`cta: {word, pre, sub}`) and the narrator saying "DM us the word X" (replaces the old "no on-screen CTA" rule).
6. Voices must match who is on screen (a woman in the photo gets a woman's voice).
7. Higgsfield image generation needs a paid plan (free plan has 3 credits and refuses); don't rely on it.
8. Sound: almost no effects (user, 2026-12-01: "overuse of background effects makes the content cheap"). No pop on scene cuts (scene_pop defaults off), no crowd noise, no dings/whooshes/beats. At most one diegetic sound per reel where the story needs it (e.g. a phone ring when a call starts). Voices carry the reel; music stays a quiet bed.
9. Visuals: reference photos are for studying what the real place looks like; build your own visuals from them (user: "I said use those images to create your own visuals"), not a slideshow of stock photos.

## 2h. PICK TOPICS FROM ANALYTICS (user, 1 Dec 2026)
Before choosing a topic, pull INSTAGRAM_GET_IG_USER_MEDIA (ig_user_id me, fields incl. insights.metric(views,reach,saved,shares,ig_reels_avg_watch_time)) and rank by views/likes/saves.
Snapshot 1 Dec 2026 (391 followers, 52 posts):
- Winners (1.5-1.9K views, 27-44 likes, most saves): counterintuitive design/behaviour stories with a hidden-design twist
  (cafeteria food tastes better without changing the recipe; more jam sold less; the crosswalk button that does nothing). ~18-19s avg watch.
- Middle (200-400): "you already understand X" analogies (restaurant = software, house = cyber security), GTA loading screen.
- Flat (120-160 views, 0 likes): the outage / company-fail / AI-fail series (WhatsApp outage, CrowdStrike, Southwest, Fyre, Klarna, drive-thru AI...). Stop leaning on these.
- Carousels/feed posts: 15-80 views. Zero comments on everything -> end on a question people can answer in one word.
Rule: pick "surprising design that changed behaviour / money" stories that tie to websites, apps and automation, and that a viewer would save or send to a friend.
Every reel gets its own world and layout built for the story (no shared template: no reused caption cards, badges, sunburst or end card).

## 2i. QUEUE
If log.md has a line marked "QUEUED: next run posts this first", post that draft (drafts/<slug>.mp4 + .caption.txt) at the start of the next run (gates still apply), move it to reels/, update its log line, and then build the day's new reel.

## 2j. SCRIPT FORMAT OF THE WINNERS + CTA (user, 1 Dec 2026)
Copy the script shape of the top reels (cafeteria, jam, crosswalk):
1. Hook = a surprising outcome in a place the viewer has personally been (a cafeteria, a grocery shelf, a street crossing, a café menu). It must be about THEM, not about a company's UI ("a button" is not personal).
2. Who ran it + the real numbers (study or reporting, named in the caption).
3. The human truth in one plain sentence (people trust what they can see; too many options freeze us; we compare).
4. ONE line that bridges to apps/websites/business. Never more.
5. CTA on screen and spoken = an easy one-word answer about the viewer ("Do you always pick the middle one? Comment YES or NO") + "Follow @moodbod.agency for more". The DM keyword (lead) lives in the caption only.
Reference: specs/2026-12-01-decoy-option-toon.json (films/decoy-toon).

## 2k. Composition learned from HyperSkalers (user reference, 2026-12-01)
- Look: black void, white wireframe objects (fine grid on faces), faint grid floor fading into fog, slow low-angle camera, one hero object per shot. Labels are small black boxes with a thin white border and white serif text (Instrument Serif); an inverted white box marks the key idea. Template: films/decoy-3d (three.js + 2D overlay).
- CTA: share to a specific person ("Send this to the friend who…"), then @moodbod.agency follow tag. The DM keyword stays in the caption only.
- Captions: no hashtags, and no speaker-name labels on the on-screen subtitles.
- Still give each reel its own objects and world; reuse the engine, not the shots.

## 2l. STORYTELLING LIKE ODDFELLOWS (user, 2026-12-01: "I like this channel, the content style and the storytelling")
Reference: instagram.com/oddfellowstv (refs: assets/refs/oddfellows_covers.jpg). Only covers and captions could be read; the videos themselves can't be fetched from here.
- What they do: each reel is a small FILM with a cast and a world that has its own logic. In "Town", little assistant characters live and work inside a town whose buildings are apps (a calendar-house that says DECEMBER, a mail-house). Figma is an abstract "nature system" film. Airbnb.org is a warm memory-like manifesto. The craft carries the engagement (38K likes / 505 comments; 6K / 110; 2K / 99). There are no hard-sell CTAs.
- Caption shape: (1) a wordplay hook line ("It takes a village. Or in this case, a Town."); (2) the brief or the problem in 1-2 lines; (3) the idea / how we made it feel; (4) a warm thank-you or why it matters. No hashtags.
- Apply to Moodbod:
  - Story beats: a character with a want → a world that reacts → a small turn → a warm payoff. Narration is sparse; let the picture tell it.
  - Recurring cast: give Moodbod a cast of tiny helpers who live inside a Windhoek small business's tools (booking-calendar house, WhatsApp post office, receipt-printer bakery). They solve relatable owner problems (missed bookings, lost orders, late invoices). The same cast returns in each episode, but each episode gets a NEW place in the town (rule 2b still holds).
  - Look: hand-drawn ink + watercolour storybook (styles: isometric-picture-book, watercolor, urban-sketch, ink-wash). Characters move. Plain paper backgrounds stay inside the safe area.
  - Alternate this story series with the analytics-led study stories (2h/2j), one each, so we can compare reach and follows.

## 2m. Theme + trial reels (user, 2026-12-01)
- The 3D wireframe look uses the Moodbod theme: dark #141414 background, off-white #F4F1EA wireframes and text, lime #D6F25A for the key object, the highlight tags and the numbers in subtitles. The user loved this ("beautiful").
- Trial reels: to pre-test a reel with non-followers, create the container with proxy_execute POST /30701905539399715/media, body {media_type: REELS, video_url, caption, thumb_offset: 2000, trial_params: {graduation_strategy: "SS_PERFORMANCE"}} (the Composio tool has no trial_params field), poll status_code until FINISHED, then INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH. A trial shows is_shared_to_feed=false.

## 2n. STORY RULES (user, 2026-12-01)
- Storytelling means a storyteller voice (past tense, a premise, a world, a turn, a quiet ending line), not an explainer with a cartoon on top.
- NO character names in narration or captions (the TTS can't pronounce invented or local names, and the user doesn't want them). Use "she", "the owner", "one helper", "the smallest one".
- Arms: in front view the F arm uses ik bend -1 and the B arm bend +1, so the elbows point outward and never fold across the chest. Hands stay below the shoulders.
- Scale: people and the "town of tools" never share a frame. The town lives inside the phone; people live in real rooms.
- Sync (user, 2026-12-01: "the animation doesn't follow the story"): put EVERY sentence in the spec as its own line, so lines.json has its exact start time, and give each sentence one visible action that starts on it. The camera moves to whoever is acting.
- Voice for stories: male narrator am_michael at speed 1.0 (the user disliked af_heart for stories and the slow British bf_emma).

## 2o. VIRAL TEMPLATE (from vyralcontent / reels-scripting skills, adopted 2026-12-01)
- Length 20–26s. Avg watch on our account is ~10s, so cut anything longer.
- Frame 1: the hook in serif on screen (3–6 words, one lime phrase) and something already moving. No title card, no logo intro.
- Contrarian / investigator hooks ("Some apps make you wait on purpose.") backed by one cited study.
- One idea, one reveal, then a named-persona send CTA: "Send this to the friend who…". Sends per reach is the metric to win.
- Post new formats as TRIAL reels first (recipe in 2m); judge on 3s hold, avg watch, and shares.

## 2p. USER VERDICT 2026-12-01
The user rejected the 3D wireframe "viral template" reel (wait-on-purpose-3d): "ugly and the UI is just shit, I prefer my original content". Do NOT post it. Don't build new reels in the 3D wireframe or midcentury-toon styles unless the user asks. Default back to the account's original content style.

## 2q. ORIGINAL STYLE IS THE DEFAULT (user, 2026-12-01: "I prefer my original content")
Reference videos: assets/refs/orig_cafeteria.mp4, orig_jam.mp4, orig_crosswalk.mp4 (the account's top 3, 1.5-1.9K views).
The look: plain offwhite or peach background, Inter headline top-left (2 short lines, one lime-highlighted phrase), small flat chars.py people on a thin ground line, a few simple props, data as dot grids or thin progress bars, a phone/app screen for the bridge, and a question at the end. Built with make_reel.py `stage` scenes; raw SVG props via `{"k":"svg","svg":...}`. Reference: tools/gen_carwash.py -> specs/2026-12-02-car-wash-head-start.json. Voice am_fenrir at speed 1.12, gap 0.16 (user: am_michael at 1.0 "sloppy and slow"). About 30-35s.

## 2r. THE ENDING MUST TRANSLATE TO THE VIEWER'S BUSINESS (user, 2026-12-01)
The CTA is not "follow for more". The last 3-4 scenes: (1) "Now think about your business" in a real small-business place (shop counter, salon), (2) the same problem in their business (form, empty card, retyped details), (3) the fix shown on a phone screen, (4) what Moodbod builds to fix it + "DM us the word X". Reference: tools/gen_carwash.py scenes 9-12.

## 2s. MULTI-VOICE IN THE 3D FORMAT (user, 2026-12-01: "including the multi voices")
NO BOXED END TAG (user, 2026-12-01: "didn't like the box"): the follow handle is serif text on a solid lime highlighted background (dark text) with a small FOLLOW FOR MORE caption above; never a bordered box, never an underline. Label tags on objects keep the box.
The 3D format also uses the voice cast (2f): 1-2 short in-world lines from named roles (owner, customer) at the start and where the viewer's problem appears, narrator elsewhere. Roles: see VOICES (top of file): narrator af_heart, customer bf_emma, owner am_michael, all at speed 1.0. No speaker labels on subtitles. Reference: specs/2026-12-02-car-wash-head-start-3d.json, films/stamp-3d (objects: car, loyalty cards with stamps, shop counter, clipboard, finish track).

## 2t. DELETING POSTS
Instagram's API cannot delete media (DELETE /{media-id} returns "Unsupported delete request", tested 2026-12-01). Never try. When the user wants low performers removed, give them the list of permalinks with 0 likes and 0 comments; they delete in the app. Zero-like list on 2026-12-01: DgZ7LOnBgob, DgZvnoFhp9s, DgZUIWeBWJy, DgHobywAn8G, DgHSgO0lJV6, Df-PUyhOB_9 (reels) and DfUjDCOjq5Q, DfTvnxDjukr, DfTtqK8jnq5 (carousels).

## 2u. MOTION PRINCIPLES (learned 2026-12-02 from a motion designer's video the user shared: "you can write the longest prompt, but AI animation still looks robotic; the secret is motion details")
Apply to every 3D reel (films/towel-3d has the first implementation, helper `sp()`):
1. Anticipation: a small dip/pull-back before an object pops or moves (sp(): -6% dip in the first 18% of the move).
2. Overshoot / follow-through: things settle past their target and return (back() easing, 1.4-1.7), never a linear or plain ease-out stop.
3. Offset / stagger: items in a group start 0.1-0.3s apart (cubes, stamps, stars), never all at once. Overlapping keyframes: the next move starts before the previous one finishes.
4. Vary the curves on purpose: ease-in for leaving, ease-out for arriving, S-curve (eio) for camera moves, bounce for stamps/stars; the choice should match the meaning (heavy = slow ease, light = quick spring).
5. Composition guides the eye: dim everything except the hero (look(o,.35)), move the camera toward what the narrator is talking about, keep one lime accent per shot.
6. Motion blur is not available in the live-render engine; fake speed with stretched trails only when the story needs speed.
7. Hook shot must already be moving at frame 1.
Source video: a 3D wireframe motion-design reel whose CTA is "Comment SKILL and I'll send you the link" (comment-keyword CTA; we keep DM keyword in the caption and never reply to comments).

## 2v. VISUAL + WRITING LANGUAGE OF THE REFERENCE REEL (user, 2026-12-02: "you didn't learn from the video, the animation and design, even the writing structure; we keep reusing the same visuals")
Reference: the motion-designer reel the user shared (frames studied). What it does, and the rules we now follow:
1. Every shot is a NEW bespoke hero object that ACTS OUT the sentence (long prompt = a long scroll over a typewriter; robotic = a robot on a turntable; "don't know how to describe" = chess pawns with question bubbles; anticipation = a slingshot pulled back; offset = a city of bars rippling in a wave; attention = an easel with a spotlight; easing = a curve with a glowing blob and trails; the product = a cipher cylinder spelling the keyword; CTA = a typed keyword pill). NEVER reuse a hero object across scenes or across reels (shop counter, plan cards, towers, cube grids and cups are now used up). Invent the metaphor from the story: doors with towels on knobs, a card whose sentence swaps, pawns that copy a leader, two restaurants with a queue.
2. BACKGROUND STAYS OURS (user, 2026-12-02: "I did not say change my background style"): the Moodbod dark #141414 void WITH the faint grid floor and fog from films/decoy-3d. Never swap to a pure black void or rings. One lime focal dot/halo on the key idea is fine; thick outer silhouette, thin interior detail, lime only on the key idea.
3. Motion demonstrates the concept (see 2u): anticipation, overshoot, stagger, camera follows the narration.
4. Subtitles small at the bottom; keep them short.
5. Script structure (about 39s): CONTRARIAN CLAIM hook (what people assume is wrong) -> "The secret is..." -> 3 to 6 concrete specifics, each tied to a new object -> the human truth in one line -> bridge to the viewer's business -> what Moodbod builds -> keyword CTA typed into a pill ("DM TOWEL") plus the send-to-a-friend line. Short sentences, concrete nouns, no filler.
6. Reference build of this language: films/towel-3d (helpers pawn(), halo(), sp()).
7. WE ARE NOT COPYING THE REFERENCE, we are learning to do better (user, 2026-12-02). Take principles (concept-acting objects, motion craft, script structure), never its look or objects.
8. METAPHORS MUST MAKE SENSE: use the literal thing. People are drawn as people (head, torso, arms, legs; films/towel-3d pawn() builds a person), hotel rooms are doors, shops are shops. NO chess pieces or other stand-ins for people, no abstract objects the viewer has to decode. Before building a scene ask: would a viewer know what this object is without being told?

## 2w. ANIMATION LESSONS FROM THE FULL REFERENCE (dense study at 4 fps, ~150 frames, 2026-12-02; the earlier 10-frame look was not enough)
What each shot actually does (principle, not look; we do not copy objects):
- Typewriter: the page FEEDS UP out of the carriage as lines type; roller rotates; arrives blurred, settles. -> the object's own mechanics are the animation.
- Robot on a turntable: stands stiff, then tilts and tumbles away. -> show the failure itself.
- Vault wheel: spins, then a BURST of light and rays when the "secret" opens. -> big reveals get a bloom + radial rays + flying particles.
- Pawns with "?" bubbles pop in staggered, bubbles morph. -> crowd = stagger.
- Pendulum chain: each segment lags the previous (overlapping action); a trail on the tip; below, bars slide with offset starts.
- Slingshot: pulls BACK first (anticipation), releases with a motion-blur streak.
- Grid of bars rippling in a wave (offset). Easel: spotlight dot + converging lines pull the eye (composition).
- Fan: blades blur into arcs, speed streaks fly past (motion blur).
- Easing shot: a curve morphs linear -> ease in -> ease out -> S-curve -> bounce while a glowing ball races a track with exactly that easing, label text changing. -> the demo IS the concept.
- Cipher cylinder: each ring spins and locks at a different time to spell the keyword, then bursts apart in light. Roller prints shapes. Keyword pill types the word.
- Transitions are WHIP-PANS: the old object streaks out sideways blurred while the next arrives from the other side blurred and settles with overshoot. No fades, no black dips.
- A glowing focal dot is in almost every shot and leads the eye; camera always drifts (orbit/tilt); shots 1.5-4s, cut on the narration.
Our engine now does (films/towel-3d/main.js): temporal motion blur (6 sub-frames per frame, shutter .05s, up to .27s around cuts), whip-pan between scenes (WHIP offsets the camera sideways), light burst() on key reveals, sp() spring with anticipation, halo() focal glow. Copy these helpers into every new 3D reel. Every scene must have an action that demonstrates its sentence with real mechanics, and every reveal gets a burst.

## 2x. People in 3D must have a visible head (user, 2026-12-02: "the people/char look headless")
The old pawn head (icosahedron r .08, edge threshold 25) rendered as almost nothing. pawn() in films/towel-3d and films/clock-3d now uses a neck plus a SphereGeometry r .115 (14x10) with edge threshold 1, so the head reads as a wire globe. Copy pawn() from films/clock-3d/main.js for any new reel; check a still of every shot that has a person before rendering.
