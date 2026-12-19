# Exodia: open list

Open items only, one line each. Full history and every detail: `docs/TODO-archive.md` (read it only when an item needs its detail). Add what Marcus asks for; when it's live, move it to Done with its version. Newest first.

## Waiting on Marcus

(Empty on purpose: his decisions go on the Exodia decisions page, his to-dos in the chat.)

## Decide later (backlog)

Not urgent, never deleted. Marcus decides these when he wants.

- [ ] **Elite as metal (27 Nov).** Elite muscles as metal, other levels keep their colours.
- [ ] **Put the Aura song in Cloudflare (not GitHub).** The store is ready; two commands upload the song and choose it.
- [ ] **(Optional, told in chat) Let Google Maps keep recording gym visits (optional).** Exodia filled the calendar from your Timeline; with location on "Always" it keeps a record, so later gym days can be filled the same way.
- [ ] **Decide: a Strength switch in Train together's squad view?** (14 Nov) Next to recovery, show everyone's strength levels on the figures.
- [ ] **Decide: turn on paid Google AI?** The free tier runs out on the strong models (3.8/3.5/3.7 Flash all answer "429 too many requests"), so notes fall to Flash-Lite, which lost "Football" for Isabella.
- [ ] **Decide: Claude for imports?** Imports use Gemini (free); Claude Sonnet 5.5 reads hard files better but needs an Anthropic API key with billing (a few cents per file).

## Epics (plan with Marcus before building)

- [ ] **Friends.** See a friend from the top of Home without it getting in the way: tap to open their Exodia (recovery, strength, recent days), one tap back to yours.
- [ ] **Training program.** Programs inside Exodia (plan days and weeks, follow along, log against them).
- [ ] **Apple Health.** Connect to the Health app (workouts, steps, bodyweight in; training out).
- [ ] **Second Brain.** A separate product idea: a zoomable universe for thoughts, notes and what you consume; one box files a note in the right place, search finds it faster than Notes. Full spec: `docs/second-brain.md`.

## To do (Claude)

- [ ] **Next level per lift (6 Dec, Marcus, build with him at the computer).** For each lift, show the next strength level and what it takes (kg × reps to reach it), in the spots where lifts and levels show.
- [x] **Hand turning still choppy after v688 (2 Dec), v691:** camera read moved to a worker (page thread never waits on it); Train together turning fixed; flick easier; cells match rows in full screen.
- [x] **Hand controls the Apple Vision Pro way (2 Dec, asked 4 times), done v692.** Pinch-drag locks to turn or scroll; let go throws it (spin / glide), pinch catches; two-hand pinch zoom; pinch twice resets (Apple: double tap); peace sign kept. Point, fist and open-hand poses removed.
- [x] **Hand mode broke again (2 Dec, late), fixed v693.** Quick turns went 15 degrees, stopped, 15 more: the glide stood still between slow camera frames (32 % of frames in the new test), now a spring that keeps moving (0 %). A pinch lost for 1-2 camera frames no longer lets go. Peace sign works in Train together (it clicked a button that only exists on Trends). Flick works with the other hand in view. Palm tracked instead of fingertips. Pinch picture = the pinching-hand emoji, white.
- [ ] **Maybe: Elite colour #EAEAEC with the Silver Surfer finish (2 Dec, his Colours panel try).** Not decided; today Elite is Exodia blue everywhere (lists, web, keys, 3D). Note: in his screenshot the light swatch nearly vanishes on the cream page (Elite rows and the key look empty), so it needs an outline or darker text there if chosen.
- [x] **Hand mode changes (2 Dec, late), done v694.** One finger up scrolls the muscles (v690 way), two open hands stop; pinch up/down does nothing; no auto zoom on picking; zoom centres the body, then the torso; guide all white emoji; Train together row centred with hands on and names above it in full screen (tools/together-check.cjs).
- [ ] **TikTok idea (2 Dec): "make it ultra fast".** The link is blocked from cloud sessions; needs what it shows.
- [x] **Switch, swap, zoom (2 Dec, late), done v695.** Pinch and pull down flips Strength/Recovery (peace kept, also with the other hand in view); Train together swap slides everyone round with ease in/out, the one going round the end dips smaller, names fade and come back; zoomed past the whole body the camera eases to the picked muscle (torso if none).
- [x] **3 Dec fixes, done v696.** Radio row squeezed (my v694 padding): the hand dots now sit outside the row. Hand switch did nothing in Train together (it clicked a Trends-only switch): now Strength there. Zoom moved each person by their own framing, so shorter people floated: one shared shift from the tallest. Turn snappier: the aim carries on at the hand's speed between camera frames, spring 3x stiffer. tools/together-check.cjs also checks spacing (fails on v695 at 1046 wide: 0 px).
- [x] **Abs one whole level harder, for everyone (3 Dec), done v697.** Sit-up and loaded-abs tables shifted up a level (08-settings). 20 vertical sit-ups at 100 kg: Elite 5.68 -> Advanced 4.68.
- [x] **Home on the computer: muscle list under the 3D body overlapped itself (4 Dec, his photo), fixed v701.** The right column's two-column list (made for the flat body) flowed 8 rows a column; with the 3D body it's one column now. Reproduced at 1440 and 1280.
- [x] **Pinch-and-pull switch made clear (4 Dec), v700:** down = Recovery, up = Strength, every time (was a toggle either way).
- [x] **Full screen keeps what was picked (4 Dec), v700:** an opened figure in Train together shows what the squad showed (Recovery stayed Recovery); only Workout opens on Strength.
- [ ] **Aura: what we'll train, smoother (4 Dec), v700, You: check it.** The colour glide and the build no longer run on top of each other: see-through first (650 ms), then the day's muscles build from the feet with a soft start and landing. Not checked on screen (no Aura test in the cloud).
- [x] **Autocomplete inline, clay and tappable (5 Dec), v713.** The rest of the name glows clay in the box; tap it (or Tab) to fill it in; the chip row above the box is gone.
- [x] **Banners cleaned (5 Dec), v712:** bodyweight = one line + Undo (restores the body); Nothing to undo/redo never shows; Worked it out gone; Welcome back says device; x only on pinned banners; New pill without x. Legs: 1 working set at 80% (no 2-set rule).
- [x] **Exodia legs = squat / hack squat / leg press at 80% (5 Dec), v711.** Squat family (incl. front, pause, box, SSB, Smith), Hack Squat, Leg Press; 2 working sets, top set >= 80% of that lift's best. His current Exodia recomputes without the leg curls.
- [x] **Leg Curl -> Seated Leg Curl (5 Dec), v710:** plain leg curl / hamstring curl logs as Seated Leg Curl; old Leg Curl sets renamed on each device's next sync (RENAMED, everyone); Lying/Standing kept. Worker prompt no longer offers plain Leg Curl.
- [x] **+ on a set: caret in the new weight, number pad up (5 Dec), v709.** Only when the row sits above where the keyboard opens, so the page never moves.
- [x] **Simple lines slow while editing a day (5 Dec), v708:** with the Editing chip on, every note went to the AI; now simple lines land on that day on the phone (test: 37 ms, 0 AI calls; was an AI call).
- [x] **Taps in the chat (5 Dec, "who added that, I never said it"), v708:** Add set, Edit numbers, Quick add, notes, accessories no longer write chat lines; still saved and undoable. Old lines stay until they scroll out.
- [x] **"on Today" reads weird (5 Dec), v707:** sentences say today / yesterday / on Tue 1 Dec (onDay in 01-core, 23 places).
- [x] **Undo banner cleaner (5 Dec, his screenshot), v706:** one line, no x, no "Undo puts it back"; Undo as clay text on the same line; long titles wrap to 2 lines. Other banners keep their two lines for now (candidates listed in chat).
- [x] **248% with no PR (5 Dec, his screenshot: Machine Chest Press 120 x 8), fixed v704.** An old light single was the yardstick while sets for reps had gone far higher; now the yardstick is the higher of the two, so over 100% only means a PR. Test: 248% -> 97%.
- [x] **% over 100 after a PR (4 Dec, his screenshot: Triceps Pushdown 47.5 x 10 twice, PR then 119%), fixed v703.** Later sets that day compare with the new best: 100%, and a lighter set after it 84% (was 100%).
- [x] **Turning by hand: v699 reverted in v702 (Marcus, 4 Dec 17:44: the morning version felt better).** Was: The tracker lost the pinch for a few frames or swapped left/right; each time the figures stopped and the grab started over. Now they keep turning at the hand's last step, and a pinch back within 400 ms carries on. Turn speed unchanged. Guarded by tools/hand-drop-check.cjs.
- [x] **Phone sideways at launch filled a third of the screen (3 Dec, his screenshot), fixed v698.** iOS gave a stale window width while turning; sideways width now falls back to the screen's long side and is measured again after the turn settles. Reproduced and fixed in a test (300 px -> 852 px).
- [ ] **You: check v696 hand mode on the Mac** (quick turn, scroll, peace in Train together, flick).
- [x] **Hand guide (2 Dec), done v692.** Glass (Apple Vision Pro glass), opens left of the hand button (above it on a phone), stays open until ×, (i) fixed left of the hand button; pinch pictures show thumb and finger touching.

- [x] **Hand mode turning choppy on MacBook (2 Dec), done v688.** Smooth and fast, never lag. Fix in v688: the figure glides to the hand every screen frame (camera 30 fps vs screen 120 Hz); tools/hand-check.cjs guards it.
- [x] **Phone: tapped muscle info closes by itself (2 Dec), done v688.** Fix in v688: every redraw opened it again; tapping it keeps it.
- [x] **Total / Symmetry line crooked (2 Dec), v689: variant A built (cells under Calves), B shown.** Two (i)s misaligned; clean it on phone and computer. Show 2-3 variants as pictures (his idea: Advanced 4.6 and Symmetry 85 as two cells under Calves, 99 kg · 194 cm under), build the best.
- [x] **Hand controls, Vision Pro style (2 Dec), done v690 (Train together centre = the existing flick; brain/notes stays an epic).** Scroll through muscles in order (traps, shoulders, rear delts...), open both hands to stop and catch one; switch Strength/Recovery by hand; Train together: choose who's in the centre; both fists: reset with an animation (all selected, zoom centred); smart zoom to the picked muscle (camera moves up for traps, feet shown while there's room). Future epic: look inside the brain (notes).
- [ ] **Stop regressions (2 Dec).** Every new ask breaks something else: add a check per fixed bug (tools/hand-check.cjs, in check.sh: turn smoothness, poses, moves, muscle info, Total cells). Added tools/turn-check.cjs (3 Dec, phone sideways at launch).
- [ ] **Epic: look inside the brain (2 Dec).** A hand move that opens the head to your notes. Plan with Marcus. Look (3 Dec): entering brain mode "locks in": the edges go subtly smoky dark and a little blurred (a soft vignette), so the centre with the notes is in focus. Calm, never overwhelming.

- [x] **Train together: copy a friend's sets (Marcus, 30 Nov), done v646.** On Train together, a friend's logged lift (Romi's Hammer Curl) copies to your day with one tap, lands glowing orange, quick to edit. On Home, for people training together who haven't logged: a pill each time someone logs (\"Marcus logged Hammer Curl · copy his sets\").
- [ ] **See-through head (asked 4 times, 30 Nov):** a head that hides what's behind it in Train together; not reproduced in tests (stripes show through the head on Trends and full screen). Needs Marcus's screenshot of the case.
-  Ask Marcus if the Train together drag still lags after v527, and in which browser (not tested in Safari).
- [ ] **Easier logging, rest of 6A (Marcus decided 16 Nov):** + lays out last time's sets as grey placeholders (warm-ups marked W) that only count once ticked; one steady "+ Add set" row under every lift (copies the next set from last time); Undo bar by the…
- [ ] **Check on Marcus's phone (16 Nov):** level-up now plays by itself on Trends once (v502); Aura switch (v501) with the song once uploaded; window resizing on the Mac app (v499).
- [ ] **Settings redo (14 Nov, Marcus).** Clear sections with space and a soft fade between them, no divider lines (CLAUDE.md).
- [ ] **Toggles as an orange underline (14 Nov):** send Marcus a picture example only (switches with just a clay line under the picked option); don't change the app until he says.
- [ ] **Invite by SMS (14 Nov).** In Add friends, after a search: share a link (the phone's share sheet / SMS) that opens Exodia and sends a friend request to the one who shared it.
- [ ] **Home logging, easier at the gym (14 Nov, proposal sent, build when Marcus says go).** Today + on Bench copies every set of last time (140, 130… even when he stopped at 130).
- [ ] **Train together, picking and title (14 Nov, Marcus).** Picking itself is done (v493: your figure opens, muscles as a list, Done).
- [ ] **Train together flow (14 Nov, proposals for Marcus):** 1) move When (a one-week strip with today) up under the headline so the order is who, when, what; 2) tapping a friend's circle on a planned day adds them to the plan at once, say so ("Romi added"…
- [ ] **3D body follow-ups (14 Nov).** Live in v465: the approved look (G + strength on shoulders, arms, chest, quads, back, by level), picking on the Book drawing, a woman's figure for female profiles, colour to each muscle's edge, desktop layout fixed, no…
- [ ] **Adam not on People on Exodia (13 Nov):** check in D1 why (list needs a name, at least one logged day, findable, not in "Friends: private names").
- [ ] **Show when Exodia runs out (8 Nov, Marcus to pick A–D):** A days left in the top line, B thin draining line, C bars drain together, D only when opened (date + bar + what to do).
- [ ] **Gym visits (8 Nov):** fill the calendar with every day Marcus was at the gym: Nordic Wellness first (app → Statistik → Senaste aktiviteter: date + gym per visit, monthly counts 2025/2026), then Nordic Performance Center, later Gymet.
- [ ] **Calendar "Show every year" (8 Nov):** each year looks whole but scrolls sideways.
- [ ] **Experiment: pill choice on the first screen (Marcus to judge, 8 Nov):** red pill = start fresh, blue pill = bring your history (Marcus, 8 Nov).
- [ ] **Vibe-coded audit (8 Nov), still open:** fewer eyebrow labels (#2), first screen shows the product with a specific headline (#6/#9), contrast of small grey text (#15), e1RM column lines (#17).
- [ ] **Computer right panel (Marcus to pick, 8 Nov):** Home = the phone Trends page, narrow, scrolls; Trends = something else (5 options sent in chat).
- [ ] **Three big epics (Marcus, 7 Nov 2026: execute perfectly when the time comes; keep through every session switch):**
- [ ] **Health + brain (Marcus's idea, 7 Nov 2026, keep until done).** Behind an **Experimental** switch in Settings, Marcus only at first, nothing loads for others:
- [ ]  Share to Exodia: Android share sheet, and the clearest way on iPhone.
- [ ]  Smoothness pass: find everything that jumps instead of animating.
- [ ]  The "Latest top set" tile on Trends jumps to Home; Return sends after one line on iPhone.
- [ ]  First visit: work on the whole landing experience with Marcus.
- [ ]  Check iPhone voice with friends again; check the fist animation on a real phone.
- [ ]  Once both friends on the shared log have answered "Who's using Exodia on this phone?", delete the SPLIT_PROFILES secret.

## Done (recent)
- [x] **Couldn't fix 890 in a set (19 Dec), done v733.** Press-and-drag to move the iPhone cursor was taken as a row swipe (slid the set, a long drag deleted it); swipes no longer start in the focused box. 4-digit e1RM no longer clipped (.setRow .e1rm min-width, nowrap).
- [x] **Going hard to find in Train together (19 Dec), done v732.** Until Going has been tapped once on the phone, it is a soft clay pill that glows four times (goingFound, localStorage exodia.goingFound; reduced motion: a still ring).
- [x] **3D view by head tracking (19 Dec), done v731.** Cube button above the hand; BlazeFace in hands-worker (task face); off-axis frustum in body3d (eye, offAxis, room); cards and titles float (html.looking, --lookX/--lookY). Not tested with a real camera here (CDN blocked): needs Marcus on Mac and phone.
- [x] **Editing yesterday moved it to today (Marcus, 14 Dec), done v730.** The Move to row appeared where the sets were, Today under the finger; now behind "Move to another day" at the end. Lift name typed in place. Review fixes: Quick add/AI date while editing, stuck Editing chip, stale fix/question, day Undo, friend copy, unfriend confirm, Going check, hand pictures in Settings.
- [x] **Black launch / "Online X h ago" (Marcus, 14 Dec), done v730.** App paints cream from frame 1 (boot hand no longer delayed); missing iPhone splash sizes added. Online is real app use; now only their own actions count, update reloads no longer count as opens, text says "Opened X ago".
- [x] **Sit-up chart showed 1 of 3 days (Romi, 14 Dec), done v729.** Sets over 20 reps were dropped from the chart; lifts without added weight now chart reps.
- [x] **"Banded Bench press 25kg" thinking / never landing, "Note: …" lost (Marcus, 13-14 Dec), done v729.** Modifier names (banded, paused, deficit…), reps-first bodyweight lines, 30xbw, 10kgx5, 45x4,4,4, weights-only singles, day words, cardio typos and Note: all land on the phone; 68 of 222 past notes now never reach the AI (was ~30). Worker: second Lite model after 3 s, 6 s per Lite, 20 s cap for typed notes.
- [x] **Bare lift name ("Decline Sit Up") filed as an idea (Romi, 6x), done v729.** Stays in the box and asks for reps.
- [x] **No reps means 1 rep, every lift (13 Dec), done v728.** Phone parser and the AI prompt (was only squat/bench/deadlift).
- [x] **"Banded Bench press 25kg" took 49-61 s (13 Dec), done v727.** Flash-Lite answered in 1 s (unclear: no reps); the second look then tried ten busy models at 7 s each. The second look now stops 12 s after the note came in.
- [x] **A friend's recent days as full days you can copy from (12 Dec), done v726.** friendDays in 13-friends: lifts and sets read only, + per lift and Copy all copy to your today (together-copy with data-from).
- [x] **Box shows the space key in shortcut examples, more examples; friends most recently active first (8 Dec), done v723.** demoFrames `.shortKey`; friends list sorted by last event, by the hour, server side.
- [x] **Tap Exodia 2.0 to update, 100,000× faster text; a friend's lift to copy within 20 s and first among pills (8 Dec), done v722.** updateFromPill (12-shell); copy pill first in pillNow; Home/Together refresh 15 s.
- [x] **Test notification in Developer (8 Dec), done v721.** Developer list → Test notification → You or a friend; `test-push` in friendsAction (admin only) sends a real one and the toast says to how many devices.
- [x] **+ put the new set under the box and number pad (7 Dec), done v720.** keepEditInView (19-inputs) scrolls any set box you type in clear of the box, its fade and the keyboard.
- [x] **"Incline smith mahine press 60 6 80 6" went to the AI (7 Dec), done v719.** Gemini was down (all 503), the retry dropped Incline. The phone now reads it: one typo per word, weight/reps in turns, Incline Smith Bench in the library.
- [x] **Only intense cardio counts on recovery (7 Dec), done v718.** Defaults per activity in CARDIO_RULES (football/plyo/spin always, run 15 min+, bike 60+, row/stairs 20+, swim/box 30+, ellipse/climb/xc 45+, padel 60+, alpine 90+, hike 120+); effort 70%+ always, "intense"/"hard"/"hårt" = 85%, "easy"/"lugnt" = 50%; the box offers a faded "intense" after short cardio.
- [x] **Calves red but row said 6 days (friend, 7 Dec), done v717.** 10 min cycling coloured its helping muscles (calves, hamstrings) full red, but the days column only counts main muscles. Helping muscles now only add fatigue.
- [x] **Chin-Up BW x 11 read 102% though 11 was done before (6 Dec), done v716.** Data was fine; sets over 10 reps never made the best, so the bar was the 10-rep set. The % now also counts earlier high-rep sets.
- [x] **Total + Symmetry line with (i) that opens in place (SBD total, BW, DOTS, what symmetry means) (2 Dec), done v681.**
- [x] **Clock showed untrained abs/calves as Beginner 1.0 (Enes, 2 Dec), done v681.** Untrained stays "–" on every day.
- [x] **Bug hunt (2 Dec), done v683–v685.** TypeScript + ESLint (no real bugs) and three parallel reviewers: 6 friend bugs (v683), 9 logging/sync (v684), 8 redraw/clock (v685).
- [x] **Left from the bug hunt, done v686:** Undo after a sync; offline voice bodyweight and recording.
- [ ] **Second sweep before friends start (2 Dec):** new user's first day, server endpoints.
- [x] **Shortcuts Marcus said Yes to (30 Nov, never built until now), done v680.** DB, IDB, DC, PBP, ABD, TB, CR, MP, SL (ABD/PBP, not AB/PB: "ab wheel" and "pb 140" start lines).
- [x] **Bodyweight in a voice note (Yes 30 Nov), done v680.** Read from Whisper's words at once and from the AI's transcript; never logged as a lift.
- [x] **Status page: Claude's own verdict per row (green/yellow/red) and a date and time (2 Dec).**
- [x] **Friend's chest in the wrong colour (Marcus, 2 Dec: Enes Advanced 4.4 showed purple; a second friend too), done v679.** Friend detection read memoSaved as a Symbol, which the first remember() replaced, so your level-ups held a friend's muscle at your seen tier (since 15 Nov). Now a real asFriend flag set by asPerson.
- [x] **Clock on a friend's page (2 Dec), done v679.** Server sends climbs (every set that beat a best); the clock's cache, open state, timers and background build are per person.
- [x] **Overall level + symmetry score in both Strength views, no wasted space (2 Dec), done v679.** Recovery has the same two lines (recovered/recovering, sets in 7 days) so switching never moves the page; the lifts line never wraps.

- ✓ remember keeps day-scoped numbers (bestBefore, priorSets, dayPrKind) before the earliest changed day; dayHits continues from the changed day (bests after each day kept); asPerson saves/restores the trackers; incremental = full recompute in 4 change cases (incr test); log a set 313→197 ms, lag limit 250 (v678)
- ✓ render skips identical pages (lastPageHtml; capped --since stamps), prCount/dayPrKind/dayLabel remembered (Home 160→48, Trends 239→87 ms at 4x); ownFont (Inter/Source Serif 4 bundled, font-display optional) for non-Apple and Bold Text; copied bracket ticks on the underline; tools/lag-check.cjs in check.sh + Health (v677). Next: incremental PR/Exodia history after a change (log a set 328 ms)
- ✓ Lag: growToggleInPlace (clock opens/closes the strip without render(); 2326→261 ms, long tasks 4030→138 ms at 4x CPU on 1,100 days), growLevels per day + growBuildSoon 6 ms slices, liftName and impressiveLifts remembered; copied lifts: .setSwipe.copied left bracket, plain From · Remove (v676)
- ✓ html.menuOpen (set in topTint): page overflow hidden under the menu, drawer scrolls itself with overscroll contain, sidebar lists contain; tested with touch swipes (v674 moved the page 400→835, v675 stays) (v675)
- ✓ growDays = calendarDays keys + visitDates (same as the calendar); growAll reuses the last levels on days that add no best (231 days in 19 ms); visit cells; .calDay.grew shimmer (grewShine) instead of a dot; "Day N of M" (v674)
- ✓ Mic: pointerdown on the mic button warms getUserMedia (shared micWarming promise), liveLine "Starting the mic…" until recorder.start, then Listening (v673)
- ✓ BW_SAID lookbehind (?<=\d) ("deadlift 250 bw 99" → "deadlift 25 0"); tools/note-check.cjs in check.sh; .desk .dock.open edge; tools/health.cjs → public/health.json, Admin Health card (v672). Ship order: bump, checks, CORE=n node tools/health.cjs
- ✓ topTint(): theme-color meta = bg mixed with the scrim while the menu is open, back on close; .overlay::before dims the safe-area strip; growMore text button removed (clock only) (v671)
- ✓ Grow strip: GROW_AHEAD 12 future weeks (faint), scroll-snap proximity on week columns, 3D body throttled to 110 ms while scrolling (text/ring every frame); iOS switch-tick removed (no effect on iOS 27), Android vibrate only (v670)
- ✓ Phone: .growScroll touch-action pan-x (body is pan-y on coarse pointers), .growScroll/.growStrip in PAGE_SWIPE_SKIP, tested with raw touch events (drag back, flick to end); buzz uses a display:none switch in <head>, made and removed per tick (the fixed one at top:0 tinted Safari's top bar white); touchmove ticks per day (v669)
- ✓ D1 over the 5M free reads (5.2M on 30 Nov): friendHistory cache by profiles.seq, seen/open events bounded in time, privateNames cached 60 s, social refresh ≥55 s apart, launchedFeatures keeps last list on failure (503, never empty), Train together keeps a failed pick (v668). Migration 0012 (events profile+kind+at, commands name+at) to apply after midnight UTC
- ✓ BW_SAID_AFTER ("99 kg body weight", log/my prefixes); "Yesterday bw 99" in KNOWN_EXAMPLES; CLAUDE.md: propose hints for new features on the Status page (v667)
- ✓ Grow scrub: no sweep, setPeople fade 260/520 only, buzz per day; buzz: vibrate or iOS 18 hidden switch tick, 35 ms apart, on every tap and showResult; BW_SAID after a number; bodyLogWith keeps the old Settings kg as a baseline for earlier days (notes, keepBody, body-save; body-save kept age/log) (v666)
- ✓ Copy pill: copyHidden by handle:date (pillGone), tap beside = no for the day unless within 1.5 s of showing (one snooze per friend per day), copySnoozed by handle (v665)
- ✓ gather/scatter steady run, gather prepares dust + warmDust, eased appear and solid (flash on return); slash ghost + chips (slashPicks); Help: helpMore details (shortcut grid, SLASHES, HELP_TRICKS) (v664). Status page moved to artifact 8H98fivfYpVgPNu2pfxnjD
- ✓ Plus centring measured (ink bbox vs box at 3x): copyPlus text "+" → plusThin svg (1.2 px low → 0), tgAdd half-pixel (41 px row text → 42), rowPlus 17 px icon in 18 box → 18, Copy all text up; prompt +, Add circle, Quick add already exact (v663)
- ✓ Bodyweight in notes: BW_SAID/bodyweightIn (clause start or after a date; 35–250; "dips bw 12" ignored) → body.log[date] (server cleanBodyLog), today also body.kg; bodyweightOn(date) for growAll scoring + "BW n" in growNow (v662)
- ✓ condenseSets gets the lift name in loggedTogether and copyCard (BW); cardio copy on Train together: no toast, view.copyUndo → inline tgUndo (undo-change) for 60 s (v661)
- ✓ Muscle audit: LIFT_MUSCLES for all 69 library lifts; MUSCLE_RULES only for unknown names, specific movements first, brand words stripped (muscleName); musclesFor used by recovery; tools/muscle-check.cjs (library, aliases, 56 traps, 1300 variants) in tools/check.sh. 24 of 117 logged names corrected (v660)
- ✓ loggedTogether rebuilt: tgLoggedCard (avatar+name+Copy all on top), tgLiftRow rows with sep lines, one 15px name size, tgAdd round + / tgHave tick; friendDay accepts cardio-only days; copyableCardio + together-copy data-cardio → setCardioParts; Copy all includes cardio (v659)
- ✓ SHORTCUTS L → Lat Pulldown, LR Lateral Raise (D1: 86 vs 12 days since Aug); liftGuess (line start, ≥3 letters, word-prefix on names/aliases, ranked by own use) → ghost in mirror + liftPick chip + Tab → takeGuess (clay mark) (v658)
- ✓ Grow: growShow fade 700/380 + body3d.sweep([head]) on changed muscles (not on open); strip PR/exodia/grew (growChanges: tier change vs previous day) + key; wheel on .growStrip (dominant axis, passes at ends) + ←/→. Avatars: AURORA style again with --avatar1…6 (clay, peach, sand, green, blue, mauve), base spread by used count, grain 1.0 (v657)
- ✓ Warm-ups: markWarmups (heavy LIBRARY lifts only, leading sets with e1RM < 80% of max(list, last time)) for quick-add and friend copy; tidyWarmups on sync (last 14 days: a W set equal to a working set loses W); @ box takes W (inputmode text) (v656)
- ✓ Friend errors: fxFailNote + Yes, build it (fixFor with "Marcus adds") / No, seen; POST friends fail-seen → events kind handled (detail = at), server drops handled from admin.failed and errors; run.label for the build banner (v655)
- ✓ Calm: html.calm + exodiacalm event when hidden/unfocused/60 s no input (not during Aura, hands, mic); body3d idleSpeed 0 → loop stops; CSS animations paused. Measured whole-Chrome CPU 16.7% → 2.0% (swiftshader). Avatars: --avatar1…8 Exodia tones by name hash, lighter self-cloud + faint neighbour, used-colour spreading, grain 0.8; favFx shine only once on together-person add (v654)
- ✓ Avatars: hue = murmur-mixed name hash over 360° (AURORA palette was 5/8 warm-purple: R, H, A, O all purple/mauve), clouds ±16–40°, --avatarSat/--avatarLight in theme.css; avatarLook pushes colliding hues a golden angle on (by hash order); togetherIcon bubble uses the friend's aurora instead of the fixed brown gradient (v653)
- ✓ MUSCLE_RULES: abs rule before overhead/press, so "Decline Sit Up" (matched /decline/) is abs not chest; checked all 117 logged names, only that one changes. Copied lifts: exercise.from + set.copied (no edited, so kg carries down), fromFriend/fromRow/copiedSet, cleared per set on typing; Copy pill → copyCard with per-lift + (view.copyOpen, stays over editDay), scrolls to the copied lift (v652)
- ✓ Full screen: tgRadios absolute over the bottom, WCO padding-top only the strip (headline band gone); WCO total right under Chrome's buttons (v651). Marcus to confirm on the Mac.
- ✓ sitUpFactor: 45°/decline 1.7, vertical/hanging/90 3 (reps path; vertical keeps the loaded path, better wins); sit-up angle picks over the box; together icon back to two bubbles + friend initial (v650)
- ✓ Pills swipe away (70 px or a flick, follows the finger, pillGone per kind); Copy pill: tap beside = snooze until next Home visit, second time = gone (v649)
- ✓ Incline standards = bench standards × [0.90, 0.87, 0.84, 0.81, 0.78] by level (studies: 25–30° incline ≈ 78–82% of flat; Strength Level's table was 90% flat). Marcus 120 incline at 100 kg: 3.4 → 3.9 (v648)
- ✓ Copy pill without ×, a tap beside it hides it (v647)
- ✓ Copy a friend's single lift (Logged list rows), Copy all, Home pill for a plan today with × (hidden per friend+lifts), friends refresh on Home on plan days (v646)
- ✓ PR: auto to Trends after 1.5 s (not while typing a set / editing a day / mic), banner cleared, muscles of the lift build up with the level-up animation; PR banner without Undo/Edit, \"tap to see it\"; Undo/Redo as toastAct pills on the last line; hint hides via :placeholder-shown (v645)
- ✓ Level-up pill (to Trends, plays once) + local notification once per muscle/level; calf raise scores merged (max of both tables' name lists); news pill: white chevrons, ×, 10 s then seen (v644). Friend's purple calves after removing the set: not reproduced (removal clears list and figure in tests); needs his log.
- ✓ Name search in the sheet rests at scrollTop 0 (was the bottom, first result hidden) (v643)
- ✓ usualStart skips sets under 40% of the top; fallback is the first working set; quick add marks only sets under 90% of the top as warm-ups (v642). Marcus's own Hammer Curl data not seen: confirm on the phone.
- ✓ See how you grew: clock tool in the figure's column (Trends, Home) and in full screen, where the strip docks at the bottom (v641)
- ✓ Aura focus/strength builds use sweep (feet up, steady) instead of buildSeq groups; x-ray pass uses the uAlpha grain so inner muscles dissolve with the body (v640). Marcus to confirm smoothness and the end-of-forming flash.
- ✓ WCO rules last in styles.css (v625 sidebar padding had undone them): sidebar below the strip, total left of Chrome's buttons, full screen padding + headline below the strip; friends list grows with screen height (v639). Waiting for Marcus to confirm on the Mac.
- ✓ Exodia 2.0 pill without chevron; box shows Exodia 1.0 greyed with a Legacy tag, not selectable (v638)
- ✓ Undo after logging: one clay Undo in the newest touched day's head row, undoes the whole note, 60 s; day kind hidden meanwhile; core flow updated (v637)
- ✓ Aura letter dust behind the figures (z 1 vs squad z 2), inside the full screen stage when open (v636)
- ✓ Hey Exodia: interim words in the box, wake wave by the pill driven by mic level (not on iOS), wider wake word, error line; mic wave follows loudness; micStream kept 2 min; tilt permission cached per visit (v635). Check on a real iPhone.
- ✓ loadSocial ignores admin.online (last seen) for its change check: no full redraw every 20 s; aura.nameOn keeps the orange name through redraws; Strength anatomy / Squad recovery titles removed (v634)
- ✓ asPerson keeps the main memo (calendar PRs were recomputed on every Train together redraw: 5.7 s → 0.08 s at 4x CPU with 732 sessions; Aura tap 4.3 s → 0.43 s); muscleLevels remembered; Exodia 2.0 box without title/tick (v633)
- ✓ Version inside the Exodia 2.0 box (tap = update), gone from beside the pill; opening the box checks for an update (v632)
- ✓ Entrance follows the person through setPeople (old.next), fixes Aura's frozen half-formed first person; rest after a throwless drag, flick restarts; x-ray pass back for 1-3 people / opened; full screen headline behind the squad, Next on top (v631)
- ✓ Colours: drag picker per row (saturation/brightness square + hue bar), hex and swatch follow, live (v630)
- ✓ Dust entrance plays fully: steady timing (frames count, max 34 ms each) instead of wall clock; waits for the person's real shape and its dust (no stand-in swap); dust shader compiled before the first one. Tested with a forced 0.9 s stall (v629)
- ✓ Sealed versions: the service worker no longer refreshes its cache file by file in the background (a deploy could mix new and old files in one open); install fetches every file with cache: reload; body3d.js in the shell. Tested with a simulated deploy (v628)
- ✓ Exodia 2.0 box animates only on the opening tap; measured copy: 81/159 notes (50.9%) on the phone at ~0.007 ms, AI median 9.4 s over 6 live dry notes (v627)
- ✓ Hand/tilt tools on every single figure (Home right panel, friend page) like Trends, hand mode keeps running there; Colours reachable from Admin (button + Developer list) (v626)
- ✓ Sidebar roomier: 44 px rows, friends 4.5 rows from 900 px high, Recent sessions takes the rest (v625)
- ✓ Train together tools as on Trends: one 36 px column bottom right, hand above full screen, Aura sound on top (v624)
- ✓ /search in the box opens the search (sidebar / phone menu) with the rest as the query; search reads notes on the phone and in the AI index; box hint example (v623)
- ✓ Sidebar fits 1440x760 up (no sidebar scroll, Undo/Redo/version always visible, friends 40 px rows, recent 36 px); WCO: sidebar top matches Chrome's corner, total/full-screen header/tgHead under the strip; Train together Strength radio back; Aura titles (Strength anatomy / Squad recovery / day muscles); dust always prebuilt (v622)
- ✓ Hand mode ends by itself (camera off) after 5 minutes with no hand moving 3% of the view (v621)
- ✓ Dust: soft muscle colour per grain, a third more grains, built and compiled when hand mode starts (no first-time stutter), reversing mid-way keeps the stream (no jump); computer hand dots 50% bigger (v620)
- ✓ See how you grew: under the anatomy, scroll the training days and the figure glides to each day's levels (day one pure Beginner), with Squat/Bench/Deadlift then; two :has() style rules no longer restyle the whole page on every change (19 ms → 1 ms at 4x CPU) (v619)
- ✓ Box hint shows the shortcuts: types b, the b glows clay, a space fills in Bench Press, then 120 5 (also s, ohp) (v619)
- ✓ Palms together instant again (also when the tracker loses touching hands); back on apart, a pinch, one hand elsewhere or 4 s with no hands; computer full screen dots up and in from the corner (v618)
- ✓ Train together: hand dots and i bottom left on the Recovery / Workout / Aura line (computer full screen: screen corner), nothing top right; full screen button beside the hand on all three figure pages (v617)
- ✓ Update button keeps page, scroll and open menu; friends list 4.5 rows with top and bottom fade; hand dots in full screen with their i beside them, guide opens above the hands; real Stockholm BUILT time (v616)
- ✓ Menu scrolls past the friends list to search, recent sessions and version again (phone); sidebar scrolls on short computer screens (v615)
- ✓ Hand dots: dots only, right clay, left Elite blue, size follows the screen (48 px phone up to 96 px on a TV), never over the figure (v614)
- ✓ Hand dots by side (right red, left blue); menu friends scroll after 5, half the gap above Friends; menu keeps its place on redraws, no jump while searching (v613)
- ✓ Palms together: figures show by default, vanish only while both open hands are clearly together, back as soon as they aren't (v612)
- ✓ Anatomy i: a source line under the levels, "Myology after Anatomy of Strength Training by Pat Manocchia", with the 3D atlas credit (v611)
- ✓ Hey Exodia: Settings → Voice switch; while the app is open, "Exodia bench 100 for 5" logs, everything else heard is dropped (v610). Not yet tried on a real iPhone.
- ✓ Exodia 2.0: tap its name in the box, it opens with "faster and smarter than 1.0", 1.0 not offered (v609)
- ✓ Phone reader: units in any order, cardio with distance or time, "today", "and" between lifts; 81 of 159 training notes (51%) log on the phone (v608)
- ✓ Hand mode: palms together turns everyone to dust that flies away, both open hands bring them back; Vanish row in the hand guide (v607)
- ✓ Dev menu Colours (admin, this device): skin, plain muscle and the five levels with colour wheel, hex and Matte / Titanium / Silver Surfer; live in lists, web, key, 3D body; PRs stay Exodia blue (v606)
- ✓ Shortcuts in the box: B120 logs Bench Press 120 (a single), "B120 5" a set of 5; B, S, D, DB, H, L, IB, OHP, C, P, CU, R, LP, LE, LC, LG, F, T, HT, RDL + space at the start of a line complete in clay, one Backspace takes it back; checked in core flows (v605)
- ✓ Done card as a message from Exodia (msg=1); Adam's quads reply sent, feedback 7 marked done (v604)
- ✓ What's new opens from its clay pill (big things with numbers, Everything in Settings), Settings glows them once and shows the hand moves (v603)
- ✓ Done cards can prefill the box (/#/done?log=Squat%20) and bring See your anatomy after the lift (v602)
- ✓ Mouse turns like the phone (k 0.012 everywhere) and lighter see-through drawing; names fade when zoomed; opened figure keeps tools, Train together opened has Strength/Recovery + muscle info; flick an open hand to swap places (v601)
- ✓ What's new highlights + every version back to v3, New pill; hand guide 3 times + (i) (v600)
- ✓ Hand button back on phones (v598); one-hand zoom: pinch and move up or down, sideways turns, axis picked per grab (v599)
- ✓ Add your height and weight pill (arrow to You); See your gym visits pill until Every session is on screen; done card Log it on the grey line's row; tilt 3x; tap a muscle makes the rest see-through again; phone muscle info full width under the figure; hand button only on computers; floating pill no longer stretched in Safari (v597)
- ✓ Your anatomy is ready as a clay pill above the box (like Back to Marcus, arrow forward), no top banner; a see-through muscle tapped says which lifts to log for its rating (v596)
- ✓ Banner actions (See it, Log it, Undo) on the title line; muscles never trained see-through on every figure (v595)
- ✓ Paste anything into the box: long text, sheets or a note about yourself (height, age, sex) import at once; a weight with no reps is a single; undated lifts go on today as Best lifts; body facts saved; unclear parts in the log; one-time "Your anatomy is ready" banner that scrolls Trends to the figure (v594)
- ✓ Hand and tilt switches bottom right on Trends and Train together, together or apart, with Aura too (tilt on phones only); Exodia/Tilt radios gone; tap beside the figures or leave full screen zooms back (v593)
- ✓ Full screen on phones in two rows (names under each, Aura too); tips as a grey line in the box; version note under menus; no redraw every 20 s when friends are unchanged (Aura 0 slow frames at 4x slower CPU) (v592)
- ✓ Notes log faster: the phone reads holds, bw, reps-first, "80 8" and "bench 110 squat 150 deadlift 210" itself; typed notes race a strong model against Flash-Lite after 2.5 s; requests typed in the box go to Marcus as feedback; one-time tips (how to log, hold/swipe, the corner arrow); CLAUDE.md lean with checks in tools/check.sh, setup moved to docs/OPERATIONS.md (v548)
- ✓ App split into public/js/ by feature, colours in public/theme.css, tools/same-screens.cjs (v547)
- ✓ Faster opening, updates ready sooner (v546)
-  ✓ Holds in seconds (plank, L-sit, planche…), BW instead of 0 kg for bodyweight work, volume counts both; onboarding in one screen (name, last name, bodyweight glow until filled, optional best SBD on today, clay Done → Home); friend figures never borrow y…
-  ✓ Abs: vertical/inverted/hanging/GHD sit-ups count bodyweight as load (est.
-  Quick add stays open for several lifts, clay check on added ones, tap again to take off, holds still; locked by a core-flows check that reverts any push breaking it (v540).
-  Plus: Quick add fills the panel (about 60% of the screen), the log is a one-line peek above it; v537's variants moved under More exercises (v539).
-  Edit mode: tap a lift's name to rename it; about 30 lift variants kept as their own lifts (seated, lying, pause, box, deficit, trap bar, rope, preacher…) and counted for Exodia arms/legs; "cedar" heard as seated (v537).
-  Seated Overhead Press is its own lift (AI list + app library; "that was seated" renames via the AI's new rename), hold a lift's name to rename it with search, taller name-search panel, no word suggestions on the box (v536).
-  Friend page (admin): messages that didn't go through in the last 7 days, with what was heard and the answer (v528).
-  Smoother 3D drag (no page redraws, layout reads or avatar shine during a drag) and Train together invite row shown from the start with a waiting Send invite (v527).
-  Level-ups shown once per account (levelsSeen in profile meta, highest level per muscle), as a small line in the figure's corner while it plays, nothing moves (v526)
-  Movement (v525, launched for everyone 19 Nov): cardio renamed Movement; running, football, swimming, skiing etc.
-  Exercise names kept short: StrengthLog's name unless it's longer than what people write (Lateral Raise, Cable Fly, Skull Crusher, Rope Pushdown); Strength radio removed from Train together (v524)
-  Recovery: 3+ working sets at half your best or more count as a moderate day, so 3×10 leg curls recover like that day's squats.
