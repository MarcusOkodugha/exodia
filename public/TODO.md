# Exodia: open list

Open items only, one line each. Full history and every detail: `docs/TODO-archive.md` (read it only when an item needs its detail). Add what Marcus asks for; when it's live, move it to Done with its version. Newest first.

**v865 IS OUT (26 Dec, 23:10): v856 to v865 are all in it.** A version that ships next is merged with main first and has a number above 865. The styles are written in `styles/`, `public/styles.css` is made of them (`node tools/css-join.cjs`). The first pictures of the head are still-8 and film7 (since v1111): a branch that draws them again takes higher numbers. Keep the long notes in `tools/safari-check.cjs`.

**How a version goes out (28 Dec):** one wish, one version: commit, `node tools/ship.cjs --fast`, about two minutes later it is on Marcus's devices alone. At night the full checks run over the whole day and everyone gets it. (Paused since 29 Dec, see the handoff below.) One step back: `node tools/ship.cjs --back`. CLAUDE.md, "THE FAST LANE".

- v1189: a day of only movement is named by everything you did, the longest first, two at most (Marcus, 2 Jan: "how is this day called only cycling"; `movementKind` in 03-days.js). It was named by the activity added first. Held by `rules` (kinds).
  - [x] On the phone the time of a day with two activities is short (1 h 34 min), and on an opened day it makes room for the names (`headTime`; Marcus, 2 Jan, by card: "Yes, short time").
  - [x] (v1194) A day with lifts says its longest activity after them, Push + Cycling (`dayKind`; only the lifts: `liftKind`; Marcus, 2 Jan, by card: "Yes, add it").
- v1191: in Mind, CNS and Anatomy beside the brain (`fleshSet`, `pick-muscle`), Open all over the list (`everySet` in `33-mind.js`; on the phone the icon after the dots), and the places of a note in the pill itself (`placeDrawn`, `.placePicks`; Marcus, 2 Jan). His verdict on the look and how smooth it is on his Mac and iPhone are open.
- v1182: the body at the start of Wrapped fills up whole before the plates come (Marcus, 2 Jan: "lagging and is not completed"): the plates' scene came 0.7 s into a build of 1.7 s, cut it off at the belly and took its picture meanwhile. One steady climb now (`flow` in `buildSeq`), and the plates wait for it (`BARE_SPARED` in `46-wrap.js`): the days count 1.25 s quicker, the light up the spine sets off 0.6 s sooner, the song's drop stays. How smooth it is on a real iPhone only he can say.
- v1188: your overall level over the level-ups in Wrapped, a friend's too (Marcus, 2 Jan: "show your over all what it went to from .. to adv 4"): `wrapOverall` and `overallSay` in `46-wrap.js`. Total's own number (`strengthNow`), as the timeline says it of those two days; it goes up with each level-up, in its level's color. Who began during the year counts from the first level each part ever got; fewer than half the parts rated, or nothing that went up: nothing is shown. No time added. Not in the video.
- v1182: a note that says itself where it goes lands there (Marcus, 2 Jan: "this should have went to songs"): `placeSaid` in `46-projects.js` reads a project and its group in front or last, English or Swedish, `placeNamed` is what the pill and `addNote` ask. Songs was only seen in front before. What only talks about the songs ("Too much bass in Exodia songs") stays in Exodia; what is to do or an idea for another project's group keeps its own part. A song name in small letters that starts like talk ("fix you") stays in Exodia too: Move. Held by `projects`.
- v1186: the level-ups in Wrapped lagged on his Mac and he missed the calf's colors (Marcus, 2 Jan). Two causes in `levelUp`: the whole body was drawn the long way while one muscle moved (`grows` in `body3d.js` now draws only that one so, the same to the pixel, held by `still`), and after a stall the clock jumped to where it should have been, past purple. It now goes on from the last picture, a third quicker until it is on time. Measured without a graphics card; how it feels on his Mac only he can say.
- v1186: a note that says itself where it goes lands there (Marcus, 2 Jan: "this should have went to songs"): `placeSaid` in `46-projects.js` reads a project and its group in front or last, English or Swedish, `placeNamed` is what the pill and `addNote` ask. Songs was only seen in front before. What only talks about the songs ("Too much bass in Exodia songs") stays in Exodia; what is to do or an idea for another project's group keeps its own part. A song name in small letters that starts like talk ("fix you") stays in Exodia too: Move. Held by `projects`.
- v1182: seen to its end, your Wrapped goes dark and the picture you would send stands there by itself, the page that was behind Share (Marcus, 2 Jan: "show them the share version"): `shareOpen(true)` from `briefStop`, only for your own and only at the end, never after the cross. Its cross leads to everybody's faces as before. Only a real iPhone shows how long the picture takes to make there.
- v1181: Stronger stands 6 dB louder beside the other songs in Wrapped (Marcus, 2 Jan: "I would tap the volume up 2 times"): `STRONG_LOUD` and `WRAP_LOUD` in `52-song.js`. All else in Wrapped went down 5.5 dB, so it never goes over full. Set by what he heard, the files can't be reached from the cloud: whether two steps is right only he can hear, and then `STRONG_LOUD` alone is the number to change (at most 2.2).
- v1179: the 911s in Wrapped have their lights on for everyone (`LAMP`, `heapLamps` in `48-plates.js`, pictures by `tools/things/lamps.py`), and there are always more of them than tanks, the weight true (`heapLoad`). A whole tank as 32 Porsches (v1178) was too many (Marcus, 2 Jan: "go back").
- v1176: in Wrapped, a friend's too, and in its video, a muscle that went up two levels or more shows each one on the way (Marcus, 2 Jan: "show from green, purple to red … maybe 1.5"). `levelUp` in `body3d.js` takes them as `via`: the next colour climbs over the one before it. `levelPlan` in `46-wrap.js` shares the time: muscles with one level wait half a beat less, so January facing today and the song stay where they were. In the video it all fits in the time it had. Not in the level-up on Home (`38-moment.js`).
- v1176: the timeline scrolls lighter (Marcus, 2 Jan: "make it faster, obviously"). Only the words of the day change, never an element (an element made the browser work out the page under it again through its `:has()` rules), it measures before it writes, the page's own `tuckCards` no longer runs for the strip, and a redraw nobody asked for waits until the days stand still (`timeStill`). Same test and machine: 183 and 163 frames in 4 s before, 218 to 225 after; the check `timeline` is as strict as it was.
- v1175: what an icon does stands on a rounded sheet that reaches out to its icon with a tab, one shape everywhere (`saySheet` in `39-says.js`, `.iconSays` in `base.css`; Marcus, 2 Jan: "so cut off"). In the box it is one line, inside the box's own line. His verdict on the look is open.
- v1174: pausing Wrapped fades the song to nothing before it is stopped, and puts it back where the picture stopped (`storyHush`, `storyHear` in `53-chapters.js`; Marcus, 2 Jan: "a loud pitch voice sound"). Measured in Chrome: it was cut at full strength. Whether the sound on his iPhone is gone only he can hear; for everyone once he says so
- v1172: a muscle under a resting mouse stays lit through a redraw (found by `hover`, 2 Jan; Marcus: "find bugs, fix them"). Every redraw (a sync, a friend) put the light back to what was clicked (`placeBody3d`, `placeBeside`) and drew the rows without theirs; now they ask `muscleLit` and `muscleStays` in 30-hover.js. A click or a raised finger still decides. Held by `hover`.
- v1170: a tap in the middle of Wrapped pauses, the sides go on and back (Marcus, 2 Jan, `storyTap`; held by `wrap-controls-check`); the unseen line of the days under it no longer takes the tap (`briefUnder`); one number leaves before the next comes (`wrapCount`); with the bottom bar on, Home's last day looked out under it: the dark goes down to the foot. Only his iPhone shows how the tap feels.
  - [ ] With the bottom bar on, the words of Wrapped stand 66 px higher than without it, so at the opening they touch the title (`--briefLow` in 37-brief.js, measured at the box; take the bar's own foot, `.menuBar`). Proposed 2 Jan, needs his yes.
- v1169: a typed run, swim, walk, hike or row keeps its distance (Marcus, 2 Jan: "Fix all"), as a ride did since v1151 (`parseCardio`, `parseLocally` in 02-history.js). Only the distance said: it stands alone, its worked-out time counts. Held by `rules` (rides).
  - [ ] Two kinds in one line ("ran 5k and swam 500 m") still become one row, Swimming 43 minutes, without a distance: `parseLocally` holds one kind of movement. Not asked yet.
  - [ ] Runs, walks and swims don't get the other half worked out with ~, as the bike does: he never answered that card of 1 Jan.
- v1166: what you write or say goes to training, only a tap on Add to Mind makes it a note (Marcus, 1 Jan: "I don't want to be worried that, this might go to notes"): also "buy milk", a date, a link, what was recorded without internet and a second tap on send, which all went to Mind by themselves; sets said in Mind land in the log as the pill says (it said Training and kept a note). Held by `tools/training-check.cjs`.
- v1164: the four checks that stopped every release (Marcus, 2 Jan: "update the checks that they should be actually good and useful without draining usage for no reason"). `brief` no longer holds where in the menu the brief stands. `taps` compares what you would notice of a tap, no longer the names inside the code, and a new button that does something is told, not refused. `ideas`: a long thought waits for a second send, as he asked 30 Dec. `wrapfriends` was right: for someone without notes the guide opened over the faces when a friend's Wrapped was stopped (`guideFirst` in 34-guide.js).
  - Which checks a full release runs: 29 were not in `tools/touches.json`, so they ran every time. Measured anew 2 Jan: 15 checks on average over the last 12 versions in place of 42. After adding a check: `node tools/touches.cjs its-name`, and commit that file. A merge that changes nothing in the app no longer runs the quick checks again.
  - Eight checks that only held a look are gone (Marcus, 2 Jan, by card: "Remove the 8"): even, metal, spin, zones, inside, look, whole, guide. The looks themselves stay as he chose them; nothing tests them by itself now. Don't make them again.
- The deadlift in Wrapped never stops turning (Marcus, 2 Jan: "not stop but just have fluid continuous turning … always smooth Aura speed"): `roll` in body3d.js turns it at the idle turn every figure has, from 60 degrees on one side, by straight ahead, to 83 on the other; it replaces the spin in and the stops at the front and the side (`liftAside`). On screen about 1.2 s longer, out of the days that go by after "You locked in" (`LIFT_CLIMB`); every drop where it was. Only his iPhone shows how smooth it is.
  - [ ] On a phone nobody touched for a minute every figure stops turning by itself (`calmCheck` in 20-gestures.js, made to spare the battery), also in the middle of Wrapped. Told to him 2 Jan, waits for his yes.
- v1156: no "muscle" in Wrapped (Marcus, 1 Jan): "Stronger in 13 places" before the level-ups, "Leveled up 13 times" under The Level-Up and in the video, "13 areas stronger" in the picture (the number stands large over its label there). Held by `tools/wrap-check.cjs` and `tools/wrap-friends-check.cjs`.
- v1163: bugs hunted (Marcus, 1 Jan: "Really interrogate the app, find bugs, fix them"). A whole new number typed after the old one takes its place (`numberAnew` in 19-inputs.js, held by `tools/clumsy-check.cjs`); the cursor still stands after the number, as he asked 28 Dec. Wrapped and the shared picture count weeks alike (`pictureSteady`). Logging: `noteFault` and `noteLeft` (07-admin.js), kept by the server and shown under Errors in Admin only after the next server change (the kinds `fault` and `left` in `EVENT_KINDS` and `stats`, src/worker.js): the place in the code and how many words, never what was typed.
  - [ ] On Marcus's devices only. Before everyone gets it these checks that failed have to be looked at (2 Jan): `wrapfriends` (a friend's Wrapped stopped halfway doesn't end in Mind with the faces; fails on v1160 without these words too), `brief` (wants the brief right under Mind, Trends stands before it since v1157), `ideas` (one long thought isn't a note at once) and `taps` (buttons new or changed since v1149).
- v1163: bugs hunted (Marcus, 1 Jan: "Really interrogate the app, find bugs, fix them"). A whole new number typed after the old one takes its place (`numberAnew` in 19-inputs.js, held by `tools/clumsy-check.cjs`); the cursor still stands after the number, as he asked 28 Dec. Wrapped and the shared picture count weeks alike (`pictureSteady`). Logging: `noteFault` and `noteLeft` (07-admin.js), shown under Errors in Admin (the kinds `fault` and `left`): the place in the code and how many words, never what was typed.
- v1156: Home first among the box's icons, in Mind and on the map as at your body full screen: home, calendar, then the other place (Marcus, 1 Jan: "always home is like the most important thing"; `doorsHtml` in 26-doors.js). Held by `tools/timeline-check.cjs`.
- v1156: the bar is a Texas deadlift bar (Marcus, 1 Jan: "make the bar look more real", "Have it be a Texas deadlift bar", "is this bar black?"). Its maker's measures in `barParts` (lift3d.js), bare steel with real knurling, chrome sleeves, caps sunk in the ends; fine lathe rings on the plates. In the Wrapped you spin into it, stand straight ahead, then turn 66 degrees aside and come closer (`liftAside`), as sharp as the screen can be (`liftSharp`); same timing. Only his iPhone shows if it is smooth.
- v1155: the deadlift (Marcus, 1 Jan: "Fix the hands … not turned in like that", "transition to it needs to be better, less lag", "show it … a little bit longer without changing the tempo or the total time"). Wrists and fingers worked out anew (`POSES` in lift3d.js). The dust is one movement: every grain sits on a point of your body and goes to the same point in the lift (`morphFor` in body3d.js). All of it is made ahead while the numbers before it stand (`liftReady`, `wrapHeld`), the bar in the worker. Seen whole about 3.6 s in place of 2.5; the time comes out of the dust itself, no other scene is shorter. Only a real iPhone shows how smooth it is.
- **Train together adds who really trained with you (Marcus, 2 Jan).** App part v1182: everyone in the workout shows, also a friend's friend. The rest waits for the next full release, because it is in the server: branch `claude/project-thread-johnwj`, `trainedNow` and `there` in src/worker.js, held by `tools/plan-check.cjs`. Who shares two lifts with you, logged within 45 minutes of each other, is added by itself and quietly; someone added after you began is in at once, sees the sets and counts. His yes, 2 Jan: people in one workout who aren't friends see each other's sets of that day, nothing else (`daySets` in the worker, same branch; `guestsOn` and `withByHandle` in 13, v1184).
- **Copy all from a friend waits in grey (Marcus, 2 Jan), v1173.** One small part waits for the next full release, because it is in the server: branch `claude/project-thread-fxamrx`, `doneLifts` in src/worker.js. Until then friends see a lift you haven't tapped yet as an empty one.
- **Train together adds who really trained with you (Marcus, 2 Jan).** App part v1182: everyone in the workout shows, also a friend's friend. The rest waits for the next full release, because it is in the server: branch `claude/project-thread-johnwj`, `trainedNow` and `there` in src/worker.js, held by `tools/plan-check.cjs`. Who shares two lifts with you, logged within 45 minutes of each other, is added by itself and quietly; someone added after you began is in at once, sees the sets and counts. His yes, 2 Jan: people in one workout who aren't friends see each other's sets of that day, nothing else (`daySets` in the worker, same branch; `guestsOn` and `withByHandle` in 13, v1185).
- v1153: swipe up and the box is there on your body full screen, the whole body in Mind, everyone in Train together and a friend's page, with Home in it (Marcus, 1 Jan, `54-box-up.js`, held by `tools/box-up-check.cjs`). Only his iPhone shows how the swipe feels. Not there: the brief and the Wrapped (the swipe brings the chapters), Music (no swipes, 28 Dec), a picture opened large, sharing, the mission.

- v1152: far down Home, a tap on Exodia at the top (phone, computer, the menu) travels up to the start, where it did nothing before (Marcus, 1 Jan; 19-inputs.js). Held by `tools/leave-check.cjs`. Only a real iPhone shows how smooth it is.

- v1154: everyone's Wrapped as full as his (Marcus, 1 Jan): a friend's has their brain, their twin (`wrapTwin(year, part)`, found among you and the friends you see) and January beside today; who got stronger without a new level sees January too (`wrapWas`); the best lift also when it was never beaten; under 8 days the best lift, levels and twin as well. The twin stood there alone for everyone who never hit Exodia: fixed in `duoOff`/`setPeople`. Held by `tools/wrap-friends-check.cjs`.
  - [ ] Exodia hits in a friend's Wrapped: their old days hold only their bests, so the server has to send the days they hit it. Needs his yes.
  - [ ] The name of a friend's year (`wrapNamed`) counts only the days they beat a best, so "Back after 40 days away" or "12 days to build on" can be wrong for them. Count the days they share, else leave the name out. Needs his yes.

- v1171: the wording for January 2027 (Marcus, 2 Jan: "Yes, all of it"): Wrapped names its year, recent days stand without one (`dayLabelFresh`), a span over New Year written in January began last year (`spanIn`), his versions in the Wrapped stop at v1149, the last of 2026.
  - [ ] The last words of the Wrapped, in place of See you in 2027: waits for his pick. Turned down 2 Jan: 2026 was the warm-up, Your move 2027, Make 2026 jealous ("Those really suck"). Calm and quiet, no hype.
  - [ ] A friend added in January still counts as of 2026 in the Wrapped: only the server knows the day (`friends.at`). Send it along with the next server change, and count by it in `wrapTogether`.

- v1140: light or dark follows the phone or computer, live, when it comes back and at the first frame (Marcus, 30 Dec); a pick in Settings against it stays. Held by `tools/dark-check.cjs` (ONLY=switch). Only a real iPhone shows the bar at the top in the installed app.

- v1135: a friend's lifts in the bell (Marcus, 30 Dec). On his computer the hidden Developer button lay over the bell and took the click; and after copying one lift the rest, and what they logged later, never waited there that day. Held by `tools/missed-check.cjs`.
- v1134: logging smarter (Marcus, 30 Dec): three bare numbers are sets, reps, kg (`threeNumbers` in 02-history.js; the AI got them before and read weight first, so 3 kg and 25 sets), what the AI answers that way round is turned (`turnedRight`); the box is for training, what reads like a note waits for a tap on Add to Mind (`note-mind`, `view.noteYes`), which then shows the place and the lock, or for a second send (`plainlyNote`, `noteMaybe`, `noteHold` in 17b-notes.js), in Mind and on the map as it was; the area question without the address. Held by `tools/training-check.cjs`.
  - [ ] The server's own instruction to the AI still says weight, reps, sets (`RAMBLE` in src/worker.js): say sets, reps, kg there with the next server change.

- v1129: the box was behind the iPhone's keyboard while typing (Marcus, 30 Dec, with a picture). When the phone leaves out the keyboard's last movement, `ensureDock` put the box down behind it and kept it there; now its place is measured while you type (`boxSeen` in 11-dock.js). Repeated with a made-up keyboard: only his iPhone shows whether it is gone. Held by `tools/keyboard-check.cjs`.

- v1140: the same, "I still can't do it" (Marcus, 30 Dec): a clicked note has the cursor in it, which counted as writing and kept it there; with the box open its clear sheet took the wheel; and a trackpad's swipe begins with almost nothing. Only his Mac shows a real trackpad.
- v1136: the wheel at the computer's right side scrolled Home, and after a note was clicked your body could not be reached (Marcus, 30 Dec). Now scrolling down from a note there brings Trends and your body, and Home stands (`sideWheel` in 43-shows.js, held by `tools/beside-check.cjs`).

## Your body in a deadlift (Marcus, 30 Dec), Developer list, his devices first

- [x] **Level-ups slide up live (1 Jan), on the phone with the body large (2 Jan), v1179.** The lift's bar over its line, then the bars go down, the body comes close to what goes up and ends nearly full size over two lines; the words drag up again. `momentWas`, `momentSlide`, `momentFold`, `momentRoom` in `38-moment.js`, held by `moment`. Smoothness only seen in tests, not on his iPhone.
- [x] Silver bar, straight on and level when locked out, the hand and the far 20 turned as on a plate that rolls (v1146).
- [x] (v1161) Straight ahead you see the steel (knurling, the plates' edges, a second light), and every plate has its number: the blank disc was a 5 kg plate (Marcus, 2 Jan). The bar's measures are right: 2350 long, 27 thick, 1435 between the collars.
- [ ] Forearms: the same long clean muscles as on the standing figure, only turned at the wrist (`move()` in `public/lift3d.js`); compare close up with the standing one.
- [x] Hands: a clear closed fist round the bar, the bar still seen through it (`POSES.top.fing`, `FIST` in `public/body3d.js`) (v1155).
- [x] (v1149) One plate for the Wrapped and the lift: the Wrapped's soft shine with the text, hand and numbers of the lift's.
- [x] (v1148, better in v1155) Wrapped: at the best lift dust into the locked-out figure and back; only once hands and forearms are right. The figure is `setLift('top')` on body3d's handle; the load is fixed in `EACH` in `lift3d.js`, any other weight still to build.
- [x] The same figure in the deadlift with the bar, spinning (v1137); hands closed on the bar, cord and nerves along the bent back (v1138).
- [x] Locked out as a third choice; bar and plates new after real photos, Exodia in the logo's letters and the metal hand; forearms, grip, start angle (v1142).
- [x] The Wrapped's own plate on the bar, live in 3D, with the logo's letters and hand; every measure from Eleiko; forearms, feet (v1144). The Wrapped's plate keeps its look.
- [ ] Later ideas of his: the figure doing the whole lift with the bar's physics; everyone's best lift in Train Together.

## Wrapped, Marcus's list of 30 Dec, one version each

- v1108: the opening. The 3D figure on the page went on being drawn under the dark, so the first words stuttered; now it rests from the tap. The name stands 0.6 s longer. Only a real iPhone shows the rest.
- v1109: a muscle that went up could build back in its old colour, when the figure got its colours again while it drained (`levelUp` in body3d.js wrote to a figure no longer on screen; seen and repeated in Chrome). The others step back to lines meanwhile, front first and then back.
- v1111: timing. Every wait in the Wrap is at least what the scene asks for (`songBeat` took off up to a quarter). You locked in stands large and alone in the dark, then why, then the PRs that came of it, counted. Each lift by its heaviest real set; favourite lift; what stands out (`wrapStandout`). One more thing is last: the song is moved unheard so your twin stands there on its third drop (`songTo`, `TWIN_LEAD`).
- v1143: Wrapped: the chapters stand faint at the foot from the start, until a chapter goes by untouched, or you pull them (`partsHint` in 53-chapters.js).
- v1131: Wrapped on the phone: the days are down, your body has the whole height above the words; a swipe up brings the chapters (`wrapStage` in 53-chapters.js). The days come up only where the hand flies to them. Only his iPhone shows how smooth it is.
- v1115: Wrapped: the plates, cars, tanks and temple back exactly as in v1109; a new version with him in the middle only after he has seen it beside this one
- v1119: the plates in the Wrapped go on from where they stand to the Burj Khalifa, never from the floor again
- v1123: the Wrapped after three judges watched it: the body built once, January beside you, one trip, the name for the year, the song softer and Stronger earlier, only the Exodia hand
- v1132: "Stronger" in everyone's Wrapped, at the same moments (`/api/wrap-song`, only with an Exodia of your own; never in the video). Admin, Beta, "Stronger in everyone's Wrapped" closes it for all others at once. The recording has no license: Marcus knows and decided (30 Dec). Held by `tools/strong-check.cjs` (ONLY=friend,friendphone,closed) and `tools/song-check.cjs`.
- v1126: Home: only the Wrapped waits there, and the first time you are on Home it catches the eye once by light, then rests as it was; the afternoon brief is a row in the menu, for now. Held by `tools/wrap-check.cjs` and `tools/brief-check.cjs`.
- v1125: the Earth at the start of the Wrapped stuttered as it began to turn: the name was cut into grains anew in every picture while it got smaller
- v1128: Wrapped: counted faster, first drop on the first car, days a week before and after, level line beside the body, the hand flies to its days, the song sooner after the click.
- v1133: Wrapped: silver 911 Turbo S with its lights on, the plates never stop until the Burj Khalifa, tonnes and metres side by side.
- v1145: the Wrapped's pile climbs to its real height for every log (tried with 2, 22 and 660 t), 4.9 cm a plate, the tonnes clear of the coach; the coach's picture drawn sharper, not rendered anew: its model isn't at hand
- v1148: the Wrapped's best lift out of dust with the weight in your hands (a deadlift only), its heading, the PR count 2.5 s shorter
- v1149: one plate in the Wrapped and on the bar
- Open: what stands under this line.
  - [ ] Wrapped, a guess before the tonnes: "You think you lifted a lot?" and you guess before it counts (Marcus, 30 Dec: "3, sure"). Not built.
  - [ ] Wrapped, every scene hype and building up more and more to one huge moment (Marcus, 30 Dec). Not built as a thing of its own.
  - [ ] Wrapped, how you became stronger over the years, a section of its own (Marcus, 30 Dec): today each big lift only says "from N kg last year".
  - [ ] Wrapped, what the judges left as small: 13 level ups one by one are long, the outlier lift shows no part of the body, the trip is on the Earth twice, two note names overlap behind See you in 2027.
- v1115: a day's tonnes without the ~ in front, on Home, in the calendar and on a visit without sets; what is counted is the same (`dayTonnes` in 02-history.js). Held by `tools/tons-check.cjs`.
- v1113: share your Wrapped as a picture or as the video (`47a-picture.js`). Only a real iPhone shows its share sheet. The name for the year becomes its title when `wrapCalled(year)` is there.
- Open: the timing of the rest; most impressive lifts and what stands out for each person; favourite lift; why you locked in; "One more thing" last, with place, person, both together and what makes you alike; chapters by keys, mouse and a handle clear of the iPhone's home bar.
- A first round of these is on branch `claude/wrapped-smooth`. Don't merge it: the review found faults in it.

## Exodia on the computer too (Marcus, 30 Dec: "teach users that they can have Exodia on the computer ... here is your link")

- v1126: Settings, On your computer: the plain address with Copy and Share, and how you get to your own log there (`computerRow` in 08-settings.js), never the private link. One tip in the box, once, after three days, never on a computer nor for who has opened Exodia on one since v1126 (`computerSeen` in 14-render.js).

## No emojis (Marcus, 30 Dec: "Exodia has like mute button emoji in Chrome and stuff. I don't want to have emojis.")

- v1118: the paperclip in front of an imported file's name is gone (v1119: also in older messages). The mute buttons are line icons already, and a muted or stopped sound is silent, so Chrome's own speaker on a tab is Chrome's.
- v1123: the white hands in the hand guide are back as they were, line icons stood there in v1121 (Marcus, 30 Dec: "Keep the old hand emojis, they were better"). Never replace them.

## Home scrolls down by itself (Marcus, 30 Dec: "Finding myself scroll down on the home page without me actually having scrolled down. After being inside the mind and stuff")

- v1117: only Mind put the page back, and once, while the iPhone's keyboard can still move it; the map, the timeline and the body full screen didn't at all, and Home then remembered the wrong place. Now one way for all of them (`pageAt`, `pageMoved` in 11-dock.js). Repeated in Chrome by moving the page by hand: only his iPhone shows whether it is gone. Held by `tools/leave-check.cjs` (PART=covers).

- v1120: the Wrapped's controls: story taps, hold to pause, the chapters stay when pulled up, it waits when you leave Exodia, arrows, click and space on the computer (`53-chapters.js`, held by `tools/wrap-controls-check.cjs`). Left: closed with the cross it goes on from the start of that chapter, not the very second; nothing says that a held finger pauses; the swipe over the home line and the song after a pause only a real iPhone shows.

## Stoic quotes in Mind and in the brief (Marcus, 30 Dec: "have those clenly in the mind and show that in my brif pick a fitting one for my brifs")

- v1112: the brief shows one line of the Stoics near its end, by the time of day and what is in it (to-dos, a decision, your training): `briefStoic` in 37-brief.js. All 11 stand under "Stoic quotes" in Thoughts, folded: `stoicRows` in 46-projects.js. Held by `tools/brief-check.cjs`.
- Only lines found in their own books are in it. Ten more under WISDOM in 03-days.js (what Exodia says while it thinks, untouched) couldn't be traced to them or are loosely worded, such as "Luck is what happens when preparation meets opportunity". Ask him before one is changed.

## The brain on Home when Exodia opens (Marcus, 30 Dec: "It lags and it changes direction, the spin, and flashes")

- v1111: the film shown until the living figure stands there went forwards and then back again, and the figure could go on backwards: now one way only, and the figure sets off from where the film is. The film is drawn picture by picture on one small canvas, no longer as one very large sheet, with the still picture behind it; graphics taken away bring the picture back. Held by `tools/open-check.cjs`. The turning back was repeated in Chrome, the empty card was not: only his iPhone shows whether it is gone.

## Released to everyone (30 Dec 2026, 03:05): v1107

Everyone has the newest version, with Mind, notes, the map and Wrapped open; Admin's one switch closes them again. The server parts that waited are in it. Still closed: login, logindoor, nameask, area, music, and `notesync` (notes on all devices for others than Marcus). Where the handoff below says otherwise, this is newer.

## Handoff (29 Dec 2026, 15:00)

Marcus, 29 Dec 14:49: "weekly usage 90 % have handof redy in the github and that now we cant aford expensiv tests and slow checks". Until he says otherwise this wins over what CLAUDE.md says about the night:

- **No full checks, at night or by day, until he says go.** The run at 03:17 is paused. The fast lane stays as it is (`node tools/ship.cjs --fast`, about a minute); a change in this list alone needs no version and no checks.
- Fetch main before you start. Everything built up to now is on GitHub; nothing waits on a computer. His private notes and the background (names, places, training, pictures) are not here because this repo is public: they are in the memory of his Claude project "Exodia", which another account can't read. Ask him instead of guessing.

### Where it stands

- **v1095** (29 Dec): Wrapped shows all you lifted as a stack of plates beside the Burj Khalifa (`towerOn`), without the music scene or anything told twice. Not yet seen on his iPhone.
- **On Marcus's devices: v1088** (29 Dec): Wrapped's first drop is the spine, the brain and the muscles closing over them (not yet seen on a real iPhone). v1087: the body in Wrapped has real levels from the start, and the sand is out of Wrapped for now (code kept, `briefSand`). v1086: Wrapped's chapters are on the real timeline. v1085: Wrapped stops at once when you go to another page while it plays (`tools/wrap-leave-check.cjs`). v1082: Wrapped's timing: soft start, songs pass into each other, body as in January until every muscle levels up once, no launch sound. v1083: chapters at the foot of the Wrapped (`53-chapters.js`), not yet tried on his iPhone. **Everyone else: v917**, the last version that passed all its checks (28 Dec).
- **Mind, notes, the map and Wrapped** are for Marcus only. He wants them opened for everyone at once, with the login first; only he opens them.

### New in v1062 to v1081 (29 Dec), almost all in Wrapped

- **Its way in:** a line on Home that shimmers, as before; the button is gone (v1062).
- **Its pace:** about three minutes instead of six, more at once (v1069); training days and tonnes count up together while the body grows (v1079).
- **What you lifted:** deep dish steel plates, then silver 911s, tanks, and a marble temple from 358 tonnes, each with its weight (v1065, v1070 to v1072, v1075, v1078). Training from before the log counts too (v1063), and a tap on the year's tonnes in Trends shows where they come from (v1068).
- **Your twin:** a signal runs over the Earth to their town just before the name (v1080).
- **Friends:** faces in the ring of their year (v1066), and a friend's Wrapped plays by the same scenes as yours (v1076). It ends in Mind with Wrapped 2026 open beside the brain (v1074).
- **The video:** ends with "What will your 2027 look like?" (v1064), about half a minute (v1067).
- **His own song, "Stronger",** from the PRs to Exodia (v1077). It failed in his demo on the iPhone; v1081 failed too; v1087 plays it through the player that already sounds, not yet seen on his iPhone. If it stays out: look for "song" in /api/pace.
- **Not Wrapped:** your own icon is one letter again (v1073).

### Built, waiting for one full run (only on his go)

All on branch `claude/project-thread-leqlza` (v1092, on top of v1081). To go on: merge main into it, then `THOUGHT="…" node tools/ship.cjs`, about an hour and a half. If it passes, everyone gets everything since v917, except what is closed. These are server parts, so the fast lane refuses them:

- Add someone afterwards to a day you trained together
- What he writes for Exodia in his notes lands on this list
- AI search from the box when the device finds nothing
- A friend's year for their Wrapped: days, kg and who they trained with
- The area a friend trains in (stays closed)
- Suggested answers in New decision
- Claude reads his own log, read only
- Letting in "Stronger" for all his devices, his note about the Wrap, and what he lifted but never logged
- Log in with Google or an email code, and "Is this you?" (stays closed)
- One switch in Admin for the big release (opens nothing by itself)

Never launch `login`, `logindoor`, `nameask`, `area` or the release: that is his. Left out: branch `claude/project-thread-26c6da-server`, its newest part, a test of the free AI on made-up workouts, which he didn't ask for.

**The run was stopped on 29 Dec, 14:51, before it finished.** Passed: dark, rules, icons, even, core, plus, clumsy, last, safari, muscles, names, percent. Failed on the first try, not looked into: `beside` (a friend's hand switch), `updates` (a visit of 0.7 s), `taps` (4 lines), `together`, `plan`, `later-sets`; the last three may be the stop itself. When it runs again, one round: if something fails, stop and tell him which one and what it holds back.

### Only Marcus can do

- **The Google key for the login:** a new Gmail for Exodia, a Google Cloud project with a web client, and its two secrets in Cloudflare. Once the login is live: connect that Gmail in Exodia's Settings, try it, then launch it in Admin.
- **Make this repo private** (he said yes on 29 Dec): GitHub, Settings, General, Danger Zone, Change visibility. Afterwards check that a push still goes live and that `.github/workflows/core-flows.yml` still runs; `builtNote` in `07-admin.js` reads GitHub without a login and will stop working.
- **Play Wrapped with "Stronger" on his iPhone** (v1087). Play it once in Music first; the page says "Ready for your Wrapped" under the song when it is. Nothing but his iPhone proves it.

### Not solved

- "Stronger" on all his devices by itself, and days, kg and who they trained with in friends' Wrapped: both need the run above.
- The app going black, and half of Home blinking black on the iPhone: never reproduced.
- A friend's three lost lifts are not back: reading them takes one command on his Mac.
- The sound in Aura on his iPhone since v905: he hasn't said whether it is back.
- Mind a little less sharp when a phone drops frames: built, waits for his yes.

### How he wants it, said 28 and 29 Dec

- Before starting, say how much of the usage it takes, as one number. From 75% used, start nothing new.
- When something is out, say which version is newest and when it came: "Newest: v1081, 14:39".
- Real, high-quality objects or none: nothing that makes Exodia look made by AI.
- Never call something ready for a demo on the iPhone when only Chrome on a computer has shown it.

## Handoff (27 Dec 2026)

Marcus, 27 Dec 23:09: "Make sure to put handoff: what you've been tasked to work out or whatever, because weekly usage is now at 94%. Put it in a GitHub document, the one we always say that we use, whatever is called the to-do or whatever, so that it learns how we worked. We had a really good session in this one. We made lots of progress, so another Claude is ready to take over. Don't tell it what to do. Tell it what I told you."

So these are his own words. Most are dictated, so some words are misheard ("the mine" is Mind, "a node" is a note, "unhover" is on hover). **[…]** is something left out because this repo is public: a name, his training or his private notes. Times are Stockholm.

### What he asked for on 27 Dec: all of it is live since v913 (28 Dec)

His words, newest first. Nine unfinished branches of the other account were put together in v913, and wide screens in Mind was built anew (its code never reached GitHub).

**Dark mode for everyone** (23:17)
> Give everyone dark mode. Put that in settings also. The button has a moon on it or something, and then a sun and that.

Live, v913.

**The smoke into Mind, once** (23:17)
> Why does he do Doom Smoke two times when I click the Mind? I think one is enough, right? When exiting Mind, it's only one. I think it's cleaner.

Never live until v918 (28 Dec: "And why does Doom Smoke show 2 times? Still"): it was made on 27 Dec and lost, with its check, when nine branches were put together in v913. The map's way in still has smoke on both sides; he wasn't asked about that.

**All of it live** (23:30)
> make it all go live now

Live, v913.

**Icons that explain themselves** (13:00, with a picture of the icons beside four bodies in Train together; the square box is the 3D view)
> unhover on these things, and maybe even some mechanic for the phone. They should be explained. Like this square box on computer, I forgot what it even does. So yeah, help me out. Tell me what it does. And I asked for some unhover thing before. So to keep it consistent, yeah, you did it in the mind, but not everywhere, which is the problem. Everywhere.

Live, v913.

**Colors, black app, flicker** (22:45, with a picture of the body in the dark: its list said Advanced for muscles the body drew purple, and the calves were nearly white)
> Okay, you see, my […] should be advanced, so the color is wrong. The calves look like a weird color. Colors never should fail. They should never fail.
>
> Also, my apps became black one time, and now they are. I don't know what this color is in the screenshot. Make sure this never fails. Something's happening where it's always reloading, and then at the top to the right, where it says My Rear Delts, Chest, Upper Back, that list flickers sometimes.

Live, v913. The app staying black was never reproduced; about 4 seconds of black when the computer takes the graphics away is still there.

**Recovery's red** (22:45)
> Also, make recovery red a slightly different color from advanced red so people don't get confused. Show me some options for that, but for now, pick the one that looks best. It can't look better than advanced. You understand?

Live, v907: dusty rose.

**A friend's lifts that vanished** (22:45)
> My friend […], you can see him in the database. He created an account and then added his squat, bench, and deadlift. Then he went and added stuff to the workout, and boom, his three squat, bench, and deadlift were gone. Undo it did not work, and you could not see them in the log. They should also be in the log.

Live, v909. The friend's own three lifts are not back: he has a command that only reads, to run on his Mac.

**Old prompts** (22:45)
> Clicking on an old prompt, you should get options to add it to the prompt box, redo it so it does again, those kinds of things, copy it, all those normal things, and edit it also.

Live, v910: Copy, Edit, Put in box, Do it again.

**Spinning in Mind** (22:45)
> What's up with spinning, not spinning in the brain? At least show when you show the whole body. Why don't you reuse the old spin that we have? This one, side to side, I don't like it. Just make it spin.

Live, v913.

**The decision tree** (22:50)
> Just build a tree and put it in. Don't ask me to add a screenshot and remove the old text and the screenshot. Show me the tree only. Have it interactive, so when I have a decision to make, I type in what it is, and then we can drag it to different states, or it moves to different states automatically.

Live, v913.

**The X in Mind, and what is orange** (22:53)
> X button is removed or something is gone from the mind. You can't exit it. It's so bad that one can disappear. It's absolutely insane. It cannot happen. Maybe it's dark mode or something messing up. Why is a play button for evening brief orange? I never said that. And when you, for example, maybe are inside the brain, then that one should be orange because it's on. If a node is locked, you know what I mean.

Live, v911.

**The to-do list in Mind** (22:58, with a picture of the To do zone: one to-do stood there both ticked off and open, "Turns a plan into action" under the title, a project as its own row under its to-do, one row without a checkbox)
> Why do we say "[…]" two times? That's so bad. Fix it.
>
> We are wasting vertical space having to do motor cortex turns, plan into action, right into do. What do you mean? What do you mean, "right into do"? Remove it. Have it clear: what is the title, what is the what, and what is the what and? Whatever, so you can more easily be in here.
>
> […] project: we need to somehow make it so it feels like that is connected to […]. […] needs to feel a bit more connected to that one, and it doesn't even have a box to tick when it's done.

Live, v913.

**Wide screens in Mind** (22:58)
> Maybe you can widen it a little bit on the computer, like the whole thing, just a little bit. Still, if you can, when the screen is super full screen and we have so much extra space, the head should still be centered. Dynamic, but try to keep it centered if it's possible.
>
> When you're inside the Mind, I don't really like how it feels. When in ultra-wide screen, it feels too dark over there under the notes, and it should be more clear that when you're hovering on projects, you can expand to see more. The default for how much it expands is too small on the computer. Use space, be smart with space on different screen sizes, and that.

Live, v913.

**Level-ups** (23:01)
> Today, when I finally hit […] and I moved to advanced, I missed the animation. So sad about it. I was looking forward to seeing it, but with our flow, we need to really be: you can't miss it. I need to click that button. You're going to show it to me until it's done.
>
> Especially for a user who maybe it's not their first time using the app, they really had a new PR. I don't want to miss it. I want to see it, and it doesn't lag. It opens anatomy and shows me information: what lift did it, with how much, what I got to, and what it takes to the next level. We already have all those components. I just need you to really open them up in a nice order and show them.

Live, v913.

**Reading notes inside Mind** (23:01)
> Something about the text now, when you're inside the mine: there's some kind of black behind the text, which I get because you want to see them, but it feels cheap and old. The blur or something. I needed to look at the whole app. It's super ultra clean, so we need to have that feeling.
>
> Inside the mine or on the mine, when you click on the zone, you can start to see more stuff, not only the titles. You can really read the notes from in there. You can expand and see everything about that in there, and pictures and everything with good mechanics that we already have, so people feel at home.
>
> Don't make up new stuff. Make it hard to use. Make it easier to use. You can zoom in and start to see. You zoom into a zone and start to see more of the details, even more.

Live, v913. Zooming the head from outside does not unfold notes yet.

**Two fingers on the body** (23:09)
> I'm preaching consistency, always, yeah, always. Spinning works now with two fingers in some places, but it doesn't work on anatomy. Come on, make it so you can still back. Don't break anything, scrolling or whatever. I just want to be able to spin the dude with two fingers normally, like people are used to.

Live, v908.

**Anatomy and CNS on together** (23:10)
> Come on, man, you should be able to turn the anatomy on. Also, when you're in the anatomy chart, I click on CNS, and I want to turn the body on too, and it doesn't work. Consistency, consistency, consistency, consistency, consistency.

Live, v913.

**The time of the update** (28 Dec 00:05)
> When I click the Exodia appeal, I need to see the damn time that update was. That's like the most important thing. And you don't have to show me V912 always. But you need to show me the time. The appeal can become wider to the right and have all those information in a clean way.

Live, v913: `pillSays`, `pillFit` (11-dock.js), held by `tools/update-check.cjs`.

### Asked him, no answer yet

- With four people in Train together, make room for the icons beside the fourth person (everyone a little smaller)?
- Heads are cut off on a short phone in Train together.
- The friend's own three lifts that vanished: the command to read them is with Marcus.
- Is the sound in Aura back on his iPhone since v905?

### What he said about how we work (21 to 27 Dec, picked from what he wrote, word for word)

**Reuse and consistency**
> do you understand our bigest enmy is now i dont enmven know how to use this becos ypu build everything from scratch when i wanted maximum reuse so you feel familjen (26 Dec 09:46, after the first morning brief had its own swipe, scroll and tap)

> And what drives me absolutely crazy is that we added this, like you did not think about to add that thing that expands what you see more of notes first time, even though we have that bar before. And then in the next view literally in notes that looks exactly the same, it's gone. This makes me lose hope in this whole project. […] it's pretty much harder to not add it on both than add it on both. […] Can you take this as an example of what not to do? (26 Dec 18:47)

> it seems like you misunderstood that note is something special, that you think I want note to work one way on training, one way in here, and one way in the brain. I want all those to work the same way once. So I don't have to learn how to use it. (26 Dec 11:12)

> I feel like next time I'm gonna say an idea and you're gonna rebuild it from scratch without looking at what is already on GitHub, what's already someone already built that is good that we can clone. And that you don't really look at it from where is this useful? Is this gonna require more steps to use and be more annoying? Then we really shouldn't add it like that. (26 Dec 13:11)

> and I said minimum clicks. […] You added more code and made it worse. (26 Dec 14:32)

**Changes he didn't ask for, and things that disappear**
> i never said to cnage it bit it was thst is the bigest problem woth how we wprk stuff becomig worse and chenged for no reson wothout mi knowledge fix it (26 Dec 09:31)

> And when I click update, I should be able to see the change log with that orange glow. I asked for it before and it gets deleted. I asked for it, it gets deleted. (26 Dec 18:47)

> Where is the doom smoke, that awesome animation we had when we clicked to go to the mind? I do not understand how you can remove this. (27 Dec 13:11; back since v901)

> how many times have we fixed the brain layout and I look and I see left temporal lobe on two sides? […] I know how I wanted it to work is already in there. Just read what I said before. (26 Dec 23:55)

**How to talk to him**
> You know I don't read this information. You need to be max 30% of the output you do right now when it comes to text. (25 Dec 20:42)

> I cannot make decisions on your text. Be concise, use more pictures. If you need to have more context for me to read, that will probably not read, put it under something that I can expand to read it. (25 Dec 20:56)

> instead of saying I don't think it's a good idea, just say I think bad idea. So even less for me to read. You understand? I'm really like this. (26 Dec 13:11)

> when you want to mention a decision that been made and they have input, so just show it to me right here. I don't want to go anywhere else. […] Give me that box so I can click on one, two, three, or four, and have screenshots there. (26 Dec 13:19)

> Can ypu pit v and time so i know when what is addded in your reports highest denity way (26 Dec 09:40)

> when you're unsure, when you want to give me a number, just give me a number and say that you're this percent unsure. (27 Dec 01:38)

**Testing and usage**
> I want it to actually be more reliable. […] really go around, click around in your test environment with your test user and click where humans probably won't click or accidentally shake their phone, accidentally open keyboard and close it […] And then I want to see screenshot, GIFs or something that with my eye, within 5 seconds, I can understand what you found and how you want to fix it. (21 Dec 12:08)

> The checks, we don't want to do useless checks. […] if we make a feature and we check in the index that this feature touches these components, those, we should check those. And then do one reasoning round if there's any else we need to check. […] Until I say, hey, I want a full system check. (26 Dec 13:21)

> And those 40-minute checks, like I think we probably, obviously don't want to break anything, but come on. If you're wasting all our usage, then we are gonna have a worse app anyway. (27 Dec 01:38)

**This list**
> can you keep it in a way where imagine when the next cloud takes over from this is going to understand. I really think we should have shared thing in I don't know, maybe the to do […] So we don't have so many files to keep track of what is shared. (26 Dec 13:15)

> Like when I say I want to summarize this or whatever we do, think about links, screenshots, they need to come too. (21 Dec 22:40)

**What he liked**
> But wow, amazing morning brief. Obviously, there's some things we can do better, but overall, absolutely fantastic job. (27 Dec 12:57)

> But, great job, really. Many things super improved. […] Great job, Claude. Amazing. I am so happy, very impressed. (26 Dec 23:44)

### How the work went

He wrote, or talked, in one chat. Each ask got a Claude session of its own with its own branch, and each shipped with `tools/ship.cjs`. The decisions of those days stand in CLAUDE.md, in the lines below and beside the code. His screenshots and the before/after pictures are not in this repo, because they show people's names and training: they are in the files of his Claude project "Exodia", which another account can't open. What his pictures of 27 Dec showed is described above.

## Shared pieces (read before you build anything)

What Exodia already has. Use the piece; never build a second one. If nothing here or in the code fits, ask Marcus first ("maximum reuse", 25 and 26 Dec). One line each: what it is, its name in the code, its file in `public/js/` by number. Open the code only when you need the piece: `grep -n "const noteTick" public/js/*.js`. What uses it, and which checks run it: `node tools/pick.cjs --who noteTick` (worked out from the code, so never written here). Read only this section: `sed -n '/^## Shared pieces/,/^## Waiting/p' public/TODO.md`.

Keeping it: at most 50 lines, only things used in more than one place. A new shared piece gets a line in the version that adds it; one that moves or goes has its line changed in that same version. No rules, history or how-to here: those stand in CLAUDE.md and beside the code.

### Pages and lists
- **On the song's beat:** `songBeat`, `songSpot`, `songLand`, `songBeats` (52-song.js): a wait that ends on a bar, a moment on a drop, the beats that come.
- The area of a point (a part of a city, a town), never an address: `areaAt()` in `51-area.js`.
- `inMiddle(words)` (`01-core.js`): a letter or number in the middle of its circle or square, everywhere (levels, avatars, counts, the i). Words on a button: `text-box` in `styles/base.css`. Measured by `tools/center-check.cjs` (v941)
- **A new screen**: a route, `<main class="page">` with `.eyebrow` and `.title`, drawn by `render` (14), opened by `route` (19). Scroll, top bar and box come with it. Example: `renderIdeas`. Never an overlay with its own scroll.
- **Heading over a list**: `<p class="section">`. **White card**: `.card`, with `.row` for its lines.
- **Row that opens something**: `.fxRow` in `.fxList`, `ICONS.chevRight` at the end (friends pages, 13).
- **Lift to pick**: `pickButton` (11). **All other lifts, A to Z, under a list of some**: `restHtml` (10). **Which group a lift is in** (push, pull, legs, arms): `liftGroup` (11). **A day's sets**: `renderSession` (03). **Face of a person**: `avatar` (13).
- **Calendar**: `renderCalendar` (08); go to a day on it with `data-day-go="2026-12-26"` or `dayGo` (24). **Row of days to choose from**: `whenStrip` (13).
- **Details beside the page on the computer**: `asideOpen`, `asideShut`, drawn by `asideHtml` (09); with nothing open the right side is `renderTrends(true)` (06).
- **Quiet line when a list is empty**: `<p class="empty">`.

### Buttons and choices
- **Every tap**: `data-action="…"`, handled in 18. **Icons**: `ICONS` (01), never a new drawing of one that is there.
- **What an icon does** (mouse resting, finger holding): comes by itself from the button's `aria-label` (39); a line more for one that needs it: `SAYS`. Never a `title`.
- **The mouse shows what a click shows**: a line in `SHOWS` for a tap that changes a card, else `restOn` (43), `first: 0` for a figure or the brain, which show it in the next picture (`setSelected(key, true)`), words and cards after `REST`; every kind of tap in `tools/clicks.json`.
- **Text button**: `.textBtn` (`.clay` for the main one). **Icon alone**: `.iconBtn`. **Round button in the box**: `.roundBtn`.
- **Switch between views**: `.segment` with `.segmentOption` and `.segmentKnob`, as `anatomySwitch` in 06.
- **Light or dark**: follows the device (`systemTurned`, 22); a pick against it is kept: `darkSet` (22), its switch in Settings `darkRow` (08), a sun and a moon on the knob; `html.night` is the dark page, for everyone.
- **Checkbox of a to-do**: `noteTick` (17b), everywhere.
- **Small choice chips**: `.chip` with `.chipFace`; where a saved note goes: `placeChips` (17b); where the words in the box go: `placePicks`, in the pill itself, `placePill`, `placeDrawn` (33); whether they join a workout's note, for the pill and the saving alike: `dayTakes` (17b).
- **Yes or no before something is removed**: the `.confirm` card over the box (11), set with `view.confirm`.
- **Orange card over the box with things to read**: `.newsCard` (14): the change log after an update, What's new, a friend's lifts to copy. Both What's new cards stand in `overBox()`: straight over the box and exactly as wide, wherever the box is.
- **A box that goes away unused flies into Notifications and waits there**: `missedLeave` with its kind in `MISSED` (43).
- **Way back, or one thing to do next, above the box**: the clay pill `.backHome` (`backDock` in 13, `pillNow` in 14).
- **Between log, brain and map**: `doorsHtml` and `doorGo` (26). **To a place on the Earth**: `earthSpot`, for a note `placeSpot` (25). **A way back on the Earth**: `earthStep` before every jump, `earthReturn` (23).
- **Dev options**: the one Developer list, `devPanel` (07); a switch in it is `devRow` (22). **Where the menu's places stand on the phone**: `menuMain` (55).

### Swipe, scroll, close
- **Swipe a row left to delete**: `.swipe` holding `.swipeDel` and `.swipeFace` (20).
- **Swipe between pages**: `pageSwipe` (20); a new page joins its list of routes. Things that slide sideways themselves go in `PAGE_SWIPE_SKIP`.
- **Hold**: `hold` (20). **Swipe a pill away**: `pillSwipe` (20). **Drag the panel over the box**: `setSheet` (11).
- **The box where it is out of sight** (a full screen thing, swiped up): one more place in `boxWhere`, what goes up with it in `boxRises` (54).
- **Line to drag for more or less text**: `grabLine` (11) with its sizes in `grabOf` (20): the panel, the notes in Mind, a long text in the box.
- **The notes in Mind on the phone**: `brainPage` (21), the same list outside and inside the brain, never styled apart; its title is the open dot (`dotsTake`, `dotsSlide`).
- **What a part of the brain is called, on the head**: `partSays` (30) while the mouse rests on it. **A list that scrolls inside a row**: `.peekList` (30, brain.css). **What stands under a part in Mind**, clicked or under the mouse: `partNotes` (30). **A linked note as a row to tap**: `linkLine` (21), hung from its note by a tree's `.treeBend` (notes.css), under a name inside the brain `insideGoes` (29).
- **A note in the middle of Mind on the computer**: `noteLine(note, true)`, opened by a click (`reading`) or only shown while the mouse rests (`readPeek`, 42). **Notes to tie it to**: `tieFits`, `tieRow` (17b).
- **A part of the head lit from the page**: `brainPeek` (body3d.js) while the mouse rests, `brainLand` for a moment; its name on the card: `partNamed` (27).
- **Nothing jumps at a redraw** (a list's own scroll, what is unfolded, the field you write in, the line you read): by itself for every page and list, `placesNow` and `placesBack` (14); never a scroll kept by hand.
- **Scroll the page**: `scrollPage` and `scroller` (11), also right when the phone lies sideways. **Keep what you tapped under the finger**: `KEEP_STILL` (17).
- **Where the finger is**: `uiPoint` (11), the same.
- **Close**: `ICONS.close` in an `.iconBtn`. The panel closes with `closeTray` (20).
- **Picture or file opened large, with zoom and pull down to close**: `fileOpen` (17g).

### Writing and notes
- **The box**: one, on every page, on the computer right under the middle of what you look at (`--boxMid` in brain.css, the head's `mindMid` in 21, held by `tools/line-check.cjs`): `openChat`, `syncDock`, `contextChip` for the line that says what you write in (11).
- **Words you can write in**: `editable` (17b) on `.noteText`, `.bnText` or `.dayWords`; keys, bold, saving and Done come from 17h.
- **A note as a row**: `noteRow` (17b) on a page, `noteLine` (21) in the brain, `noteMini` (17b) in the panel, `mapNote` (17e) on the map. Pick by where it stands; never a fifth.
- **A redraw nobody asked for, while the days are scrolled**: `timeStill` (35), it waits until they stand still.
- **The day a note belongs to**: `noteOn` (17a), never `note.at`; newest first by it: `byDay`; the words beside it: `noteStamp`.
- **New note**: `addNote`; **save**: `saveNotes`; **notes you may show**: `seenNotes`, which leaves the locked ones out (17b).
- **Where a typed line goes (set, note or question)**: `destination` (17b); whether you chose Mind for it: `plainlyNote` (17b), whether it is talk from a training day: `gymTalk` (17b). **A line read as sets on the phone**: `parseLocally` (02).
- **Into the brain from anywhere**: `mindGo`, to one note `mindNote`, to what is about someone or something `askNotes` (33). There is no Notes page. Out of it: every way passes `brainShow` (21), which takes the note names away and puts the page back where it stood; `tools/leave-check.cjs` holds it.
- **Back to the first view of the brain, outside and inside**: `brainCentre` (29). **A zone's name, place, what it is for**: `BRAIN_PARTS` (21), nowhere else. **The guide in the mind**: `guideOpen` (34).
- **A long text into whole notes**: `takeLong`, its page `renderIdeas`, its pieces `cutUnits` and `cutParts` (17i).
- **What you can do with a note**: `noteActs` (17b), the same under every note. **Delete a whole note, with Undo**: `noteGone` (17b), and its one button, in the box beside Done: `writeEnds` (17h); `noteInto` (17b) puts the cursor in a note you open. **Lines drawn as a tree**: `line.deep`, `treeRails` (36); **the lines under a note**, everywhere: `linesHtml` (40), with **decisions you type, drag and answer** in a tree that asks something: `decidesOn`, `decideTake`. **Which place the words suggest**: `placeGoes` (33).
- **What Exodia filled in**: `madeWords` and `madePanel` (17e). **Pictures and files on a note**: `noteFiles`, `filePick` (17g).
- **To a linked note, along the line between them**: `brainTo(note, from)` in the brain, `mindNote(note, from)` from a page (21, 33).
- **An old note or picture that comes back**: `memoryToday` (31).
- **Mic**: `startListening`, `stopRecording` (15).

### Messages and movement
- **Something you once said, with Copy, Edit, Put in box, Do it again under it**: `saidBubble` (06), wherever your own words stand in a chat.
- **Banner**: `note` (15). **A change you can undo**: `changeWithUndo` (15). **A one-time tip in the box**: `tipOnce` (14).
- **Tick under the finger**: `buzz` (01). **Something new grows in**: `growIn` (18), with the one curve `GLIDE` (17). **Less movement asked for**: `reducedMotion` (01).
- **Into the dark or out of it**: `throughDark` (21).
- **Words forming out of dust**: `dustWords` (13), as in Aura and the brief. **Sand that moves to a sound**: `sandOn(host, { hears, room, follows })`, `sandOff` (37), what it hears: `earHeard`. **Playing a song, Spotify**: `musicOpen` (41).

### Numbers, days, saving
- **Colours**: names in `public/theme.css`, in JS `themeColour` (01). **Elite's square**: the class `tierElite`, metal by itself (strength.css), never a flat colour.
- **Days**: `todayIso`, `addDays`, `dayLabel`, `onDay` inside a sentence (01); time of day `clock` (17b).
- **A set in words**: `setWords`; **sets that count**: `validSets`; **e1RM**: `estimate` (01); **your best**: `bestOverall`; **PR**: `prKind`, the best one of a day `bestPr`, why it is one `prWhy`; **a lift's best set of a day**: `bestSet`, `topSets` (the rest in 02).
- **Text into HTML**: `esc` (01), always. **Save the log**: `save` (01). **A small setting on this phone**: `keep`, `kept` (14).
- **Ask the server**: `timedFetch` (02). **Heavy answers worked out once**: `remember` (02).
- **Days on a line (timeline)**, the only one, also on the Earth and by the clock at a body: `timeOpen(iso)`, `timeClose`, `view.time`, to a day from anywhere `timeVisit(iso, note)`, what stands under it `timeMoreHtml`, `timeBands` for what lasts more days (35); a mouse wheel over a strip of days: `sideways` (06).
- **Who you trained with on a past day**: `withWords(iso)` in words, `withFaces(iso)` as faces, `facesOf(names)` for any row of people (13).
- **Beta or not**: `featureOn` (12), `notesOn`, `brainOn`, `earthOn`. **Computer or phone**: `desktopQuery` (08).
- **Words over the brain, outside and inside**: never a shadow or a shade behind them; `makeClear` (`brain3d.js`) makes the dust quiet where they stand, told with `body3d.brainRoom(name, area)` outside, `inside.rooms` inside. **More of a note the closer you come**: `insideTold`, `insideTells` (29).
- **Going somewhere inside the brain** (a link, a dot, a zone): `insideTrip`, where it ends `insideSeat` (29). **The light on the line between notes, outside and inside**: `TRIP` (`brain3d.js`). **The line round the picked part**: `makeRim`, the same file.
- **A level-up or PR on screen until Done**: `moments`, `momentOpen` (38); the words about a lift's set, level and next level: `liftSetSays`, `levelBox`, `nextSays` (06).
- **Reading a graph by finger or mouse**: `.trend.reads` with `trendReader` for its days and words (04), `trendTo` (20).
- **How far a lift is from a level**: the bar `levelBar`, in kg or reps `liftTarget`; what each lift gives a muscle and what it alone needs `muscleParts`; a lift's own next level under its chart `liftNext` (06).
- **Anatomy and CNS on or off**: `cnsRows()` in a list, `cnsTools()` as icons, always the pair; `fleshOn()` says what shows, `fleshShown()` puts it on the body (21); also beside the brain alone. **Every category in Mind open at once**: `everyOn`, `everySet` (33).
- **The 3D body in a lift**: `setLift` (body3d.js) with the pose and the bent bar with Exodia's plates in `public/lift3d.js` (`posed`, `makeBar`); two poses (`POSES`: `on`, `top`); switched on in the Developer list. Next poses go there. Into it and back as dust in one movement: `liftDust`, and `liftReady` some seconds before, so nothing is built while it moves. Steel mirrors `things/room.webp` (`tools/things/room.py`); what stands raised on the plates: `things/marks.json` (`tools/things/plate_marks.py`).
- **3D body**: `body3dSlot` (06); a second one beside Home on the computer: `bodyBeside`, opened with `besideOpen`; the one the hand, tilt and 3D view move is `steered` (13). **As a friend's log**: `asPerson` with `friendState` (13).

- **A drawing true to scale beside your figure** (a dark stage, light and shadow; pictures of real 3D models, never drawn): `stageOn`, `heapOn`, `heapPicture`, `plateYou` (48), a friend's too: `wrapHeap(mine, days, kg, who)` (50).
- **Find anything**: `findAll(query, asked)` ranks notes, lifts, days, places, friends and pages, `findSaid` says what is a search, `foundRows` draws them, `findOpen` goes there (45). Never a second search.
- **Done**: `doneIcon()` in a `.roundBtn.send` (17h), `ICONS.trash` for Delete, never next to each other; a tap beside is Done too.
- **Read a note in the middle**: `brainGo({ sel, note })` does it by itself on the computer (`readSync`, 42). **A note's few words**: `gistOf(text, words, letters)` (27). **Two notes tied by hand**: `tieSet` (17b).
- **Read a note in the middle**: `brainGo({ sel, note })` does it by itself on the computer (`readSync`, 42). **A note's few words**: `gistOf(text, words, letters)` (27). **Two notes tied by hand**: `tieSet` (17b). **A project and its steps in To do**: `projectOf`, a list with them under it `inProjects` (17b). **Groups in Projects** (Exodia, Songs): `projTree` says where a note hangs, `projRows` the list, `projDraw` draws it, `songOf` reads the song, `placeNamed` the place a note names itself (46).
- **Boxes of weeks and a month under the timeline**: `timeWeeks`, `timeMonths` (35), in every place it stands.

### What a change can break
Which files use a piece besides the one that makes it. Written by `node tools/used.cjs --list`; one piece, with its stylesheet: `node tools/used.cjs noteTick .toast`.
everywhere: `.eyebrow` `.title` `render` `route` `.card` `.row` `ICONS` `.textBtn` `.clay` `.iconBtn` `.segment` `.chip` `.chipFace` `.confirm` `.swipe` `hold` `syncDock` `.dayWords` `saveNotes` `noteFiles` `note` `reducedMotion` `todayIso` `addDays` `dayLabel` `onDay` `clock` `validSets` `estimate` `esc` `save` `keep` `kept` `timedFetch` `remember` `sideways` `featureOn` `notesOn` `brainOn` `earthOn` `desktopQuery` · 02 06 15 18 20 21 35: `buzz` · 03 06 08 09 10: `prKind` · 03 17e 21: `editable` · 03 18 20: `.swipeFace` · 03 20: `.swipeDel` · 04 06 07 09 12 13 18: `.segmentOption` · 04 06 13: `themeColour` · 05 06 16: `bestOverall` · 06: `renderCalendar` `asPerson` `friendState` · 06 21 22 33: `byDay` · 06 23 24 26 29 32: `throughDark` · 07 12 17 18 19 20: `scroller` · 07 16 17 18: `closeTray` · 07 18 19: `scrollPage` · 08 17b: `earthSpot` · 09 11 17a 24 25 28: `seenNotes` · 09 13 17e 17g 24 32: `noteRow` · 09 13 18 20 22: `body3dSlot` · 10: `pickButton` · 11: `tipOnce` · 11 12 17b 17h 19 26 35: `.roundBtn` · 11 13 15 17g 21 33: `destination` · 11 17b: `placePicks` · 11 17b 17e 17g 17h 23: `.noteText` · 11 17b 17e 17h 21 29: `.bnText` · 11 17b 17f 17g 17h 21: `madePanel` · 11 23: `doorsHtml` · 12 13 14: `.backHome` · 12 14: `backDock` · 12 17g 17h: `contextChip` · 13: `.fxRow` `.fxList` · 14: `renderBrief` `.newsCard` · 15 16 17 17b 17g 18 19: `openChat` · 15 18 19 32: `setWords` · 16 18: `renderSession` · 17 17b 21: `parseLocally` · 17 18: `stopRecording` · 17 18 19 20: `setSheet` · 17a: `noteMini` · 17b: `placePill` `mindNote` · 17b 17e 21 24: `growIn` · 17b 17h 21: `madeWords` · 17b 21: `noteStamp` `askNotes` `placeGoes` · 17b 21 24 25 31 33 35: `noteOn` · 17b 21 26: `placeSpot` · 17e 21 22: `noteTick` · 17g 17h 21 25: `addNote` · 17h 18: `filePick` · 17h 18 19: `changeWithUndo` · 18: `.segmentKnob` `KEEP_STILL` `startListening` `GLIDE` · 18 19: `asideShut` · 18 21: `asideOpen` · 19: `briefOn` · 19 26 32: `mindGo` · 20: `uiPoint` · 21: `placeChips` `grabLine` `noteActs` · 21 35: `doorGo` · 23 28: `mapNote` · 23 33 35: `dayGo` · 32: `memoryToday` · 33: `noteLine`

## Waiting on Marcus

(Empty on purpose: his decisions go on the Exodia decisions page, his to-dos in the chat.)

## Decide later (backlog)

Not urgent, never deleted. Marcus decides these when he wants.

- [x] v1091: a note in Mind is easy to select and delete (Marcus, 29 Dec): the coloured line stands by the note you clicked, `frontPick` in 21-brain.js; Delete on the keyboard takes it, `noteMarked` in 42-read.js; Undo is one glass everywhere, `.toast.inline`. Held by `away`.
- [x] **A hold in Trends shows its time (clumsy test, 29 Dec), v1025.** A plank said 0 kg × 1 in the list and at the top; `longestHold` (02).
- [x] **The box in Mind and on the map is as tall before you write as after, `dockBox` (12) (clumsy test, 29 Dec), v1029.**
- [x] **The level-up pill waits while "is that right?" stands there (clumsy test, 29 Dec), v1031.**
- [x] **The time of a hold fits in the day under the timeline (clumsy test, 29 Dec), v1034.**
- [x] **Writing in the box with a note open says so (`brainHint`), the brain stays (`brainDraft`) (clumsy test, 29 Dec), v1037.**
- [x] **The top bar is solid while a day is edited (clumsy test, 29 Dec), v1038.**
- [x] **Names in Mind stay clear of the list and of the ring (`namesPut`, 27) (clumsy test, 29 Dec), v1041.**
- [x] **To-do circles beside the timeline in Mind (clumsy test, 29 Dec), v1042.**
- [x] **One weight and three sets of reps or more is read on the phone (`repsInRow`, 02) (clumsy test, 29 Dec), v1060.**
- [x] **New decision fits any decision (28 Dec), beta `notes`.** Simple questions with answers to tap, one at a time (`ownSteps`, `ownAsk` in 40-decide.js, `/api/note-decide`), held by `tools/decide-check.cjs`. The AI's own answers can only be tried live: `/api/note-check?decide=0` to 7. Marcus to try it on his phone.
- [x] **A day you trained together, opened in Train together (28 Dec).** `day-together` on the faces, `visitedDay`, `wasThere`, `wasSet` (13). Adding someone who was forgotten: `was` in the worker; held by `tools/plan-check.cjs`.
- [x] **Everyone you trained with, in one line, and the letter in the middle (28 Dec), v918.** `facesOf`, `avatarLetters` (13), held by `tools/plan-check.cjs`. Elite's square is the same size as the other levels.
- [x] **Level-ups and PRs you can't miss (27 Dec), v913.** `public/js/38-moment.js`, held by `tools/moment-check.cjs`: opens the anatomy by itself, stays until Done, says the lift, the set, the level and the next one. His incline bench of 27 Dec comes once more.
- [x] **Anatomy and CNS on together wherever the body stands (27 Dec), v913, beta `brain`.** Only the whole body in Mind had it (v893). `cnsRows`/`cnsTools` in 21-brain.js, held by `tools/flesh-check.cjs`. Marcus to confirm on his iPhone.
- [x] **Clean words and whole notes in Mind (27 Dec), v913, beta `brain`.** No black behind the text: `makeClear` in brain3d.js; a zone on the phone shows whole notes; coming closer inside unfolds a name into the note and its picture (`insideTold`, 29-inside.js). Held by `tools/air-check.cjs`. The computer's shade under the list on the right is the thread about wide screens.
- [x] **Dark mode for everyone (27 Dec), v913.** A switch in Settings, under Look, with a sun and a moon; per device, light until you tap it. Held by `tools/dark-check.cjs`, which also looks at a friend's pages now.
- [x] **Wide screens in Mind, and the time in the Exodia 2.0 pill (27 and 28 Dec), v913.** `mindWide`, `headX` (21), `peekRows` (30), the list's own quiet place inside in `insideRooms` (29), held by `tools/hover-check.cjs`; `pillSays`, `pillFit` (11), held by `tools/update-check.cjs`.
- [x] **Body colors never fail, no flicker, no reload in sight (27 Dec), v913.** Muscles kept an old level's color until their level-up had played, which never happens beside Home or in Mind (`body3dPerson` in 06-body.js); the opened body's list was made new at every redraw (`syncB3dList`); a version loaded while Exodia stood beside another window (`outOfSight` in 12-shell.js). Held by `tools/colours-check.cjs`.
- [ ] **The app turning black once on a computer (27 Dec).** Not reproduced. Known: when the computer takes the graphics away, the opened body is black for about 4 s and then comes back.
- [x] **Two fingers turn the body on every page (Marcus, 27 Dec: "spin the dude with two fingers normally"), v908.** Sideways turns it, up and down scrolls as before (`wheelTurn` in body3d.js, held by `tools/letgo-check.cjs`). On the body itself sideways no longer goes back a page; beside it, it does. Marcus to confirm the pace on his Mac.
- [x] **Two fingers turn the brain from outside, a bright cross inside, Newest opens on hover (27 Dec), v904, beta `brain`.** The wheel in body3d.js, `peekKey` in 30-hover.js, held by `tools/hover-check.cjs`. Marcus to confirm the pace on his Mac.
- [x] **Notes simple to use (27 Dec), v891.** The examples in an empty zone are gone (they looked like his notes and filled the box); Delete stands in one place, in the box beside Done, wherever a note is opened; Done closes a note in the calendar and beside Home too. Marcus to confirm on his iPhone and computer.
- [x] **Elite as metal (27 Nov, his colour 26 Dec), v890.** #E6D1A3 with the Silver Surfer finish for everybody; on everything flat it is `--eliteMetal`: lists, level key, strength web, best lifts, the card of a muscle, Total.
- [ ] **Put the Aura song in Cloudflare (not GitHub).** The store is ready; two commands upload the song and choose it.
- [ ] **(Optional, told in chat) Let Google Maps keep recording gym visits (optional).** Exodia filled the calendar from your Timeline; with location on "Always" it keeps a record, so later gym days can be filled the same way.
- [x] **The smoke into Mind comes back by itself (27 Dec), v901.** Once the graphics were taken away (sleep), it stayed a plain dark until a reload; `smokeMake` in 21-brain.js makes it anew, held by `tools/smoke-check.cjs`. Not proven that this was the cause on his Mac.
- [x] **Your whole body beside Home on the computer again (26 Dec), v895.** Since v832 the head on the Mind card had the only 3D figure; the right side now has one of its own (`bodyBeside` in 06-body.js, held by `tools/beside-check.cjs`).
- [x] **Checkboxes of to-dos on the left, in line with the square or dot (26 Dec), v895, beta `notes`.** The styles beside `.noteTick` in notes.css, held by `tools/tick-check.cjs`.
- [x] **Grey sets: only the next one, only its numbers; the morning brief goes into Mind (26 Dec, both his yes), v866.** `liftRows` in 03-days.js, held by `tools/last-check.cjs`. The page `#/brief` and its button are gone; `public/sand.js` stays for songs.
- [x] **Travel between linked notes, everywhere (26 Dec), v837.** A link only travelled from a note that was already open; now from under any note, from a day, on the computer and inside, through the head and out again. Held by `tools/travel-check.cjs`.
- [x] **A Strength switch in Train together's squad view** (14 Nov; in the app since v622) Next to recovery, show everyone's strength levels on the figures.
- [ ] **Decide: turn on paid Google AI?** The free tier runs out on the strong models (3.8/3.5/3.7 Flash all answer "429 too many requests"), so notes fall to Flash-Lite, which lost "Football" for Isabella.
- [ ] **Decide: Claude for imports?** Imports use Gemini (free); Claude Sonnet 5.5 reads hard files better but needs an Anthropic API key with billing (a few cents per file).

## Epics (plan with Marcus before building)
- [ ] **The big release: Mind, notes, the map and Wrapped for everyone at once (Marcus, 28 Dec). Opens only when he says so.** In this order: (1) login: open `login`, so everyone in ties their own to their log, then `logindoor`, or a name still opens a log with its notes; (2) which AI reads typed workouts: Google's free one may not be used for people in the EU, `/api/note-check?workout=0..9&ai=now|0..4` compares it with Cloudflare's free ones on made-up lines; (3) the free amounts, shared by everybody: 10,000 Neurons a day (AI and mic), 1 GB and 1,000 saves a day for pictures; (4) one try on an ordinary iPhone and a Samsung. The switch: Admin, Dashboard, "The big release", Pull back closes it and deletes nothing. Wrapped alone would need its own small job: it stands on Mind's figure and the map.
- [ ] **Exodia Wrap, before New Year (Marcus, 28 Dec: "You see your training, you see your friends, your leaves, your PRs. We want to show everything, like a brief but everything: music played, friends you added, connected with, and everything"), first version v961, feature `wrap`, Marcus only.** `46-wrap.js`, played by the brief (`briefPlay(year)`), held by `tools/wrap-check.cjs`. "Leaves" is read as levels. Open: what he says when he has seen it; friends only when he says so (someone without the brain, notes and map has no player yet: it stands on them). Songs are counted from v961 on, so for 2026 it is mostly a song he wrote down. For a later year than 2026 the day you became friends has to come from the server (`friends.at`).
  - [x] The body cut off and smeared on the iPhone (Marcus, 28 Dec, two pictures; "Dont draw less sharp"): since v745 (22 Dec, made against lag) a moving body was drawn in a smaller picture, sized for the finger and used for the slow turn too. First only made to fit (v974), then taken out: body and brain are never drawn less sharp, not while they move and not in lag, v980. Costs the phone 2 to 3 times the points while it moves; watch the "turn" and "rest" rows in /api/pace. Held by `tools/smear-check.cjs`, by day too. Not yet confirmed on his iPhone.
  - [x] Hours (Marcus, 28 Dec: "Atlest 2hours of trainig ?????", "take my avg tile and calulate that for all teanigs days rhis year"): his average time × this year's training days, said as "About", with the two numbers over it; the average is the calendar's own (`visitAverage`), v978.
  - [x] Your twin in the Wrap (Marcus, 28 Dec: "also show tour twin"): the friend whose lifts and strength are most like yours, from the best sets they share anyway (`wrapTwin()`), the two of you side by side, v986.
  - [x] Names clear of the words when people stand side by side, in the brief as in the Wrap (28 Dec), v988.
  - [x] As clear as Spotify: "Your Exodia Wrapped 2026 is ready", on a line of its own under the greeting, over the brief (Marcus, 28 Dec), v982.
  - [x] The song in the Wrap never jumps (Marcus, 28 Dec: "You're skipping a part"): it begins where its drop comes by itself when your body has grown, and waits while the launch or your own song is heard; the brief had the same jump, v990.
  - [x] Share it as a video (Marcus, 28 Dec: "share your Exodia wrap to social media", "Get your own Exodia"): 27 seconds, tall, with the launch's sound, made on the phone, `47-share.js`; the share button beside the Wrap on Home once you have seen it, v996. Only a real iPhone shows the share sheet and its own encoder.
  - [x] The video again (Marcus, 29 Dec: "why is the head so ugly? Why is the low res not see-through?", "have the music that I picked in that wrap", "we don't want to oversell it"): see-through head with the brain, your Wrapped song with its drop, a quiet end without a button, v1036.
  - [x] The video asks "What will your 2027 look like?" again (Marcus, 29 Dec: "insinuate that somehow … I like it"): over an untrained body and an empty year, then the hand, v1063
  - [ ] What you lifted as a vehicle in the video, once its new drawing is there (`shareScenes`, after the drop).
  - [x] The share button in the last scene of the Wrap too: Share, in the row of its sound and stop (`shareLast()`), v1012.
  - [x] No blurred black boxes inside the mind in the Wrap (Marcus, 29 Dec: "looks super ugly"): the dust was cut out for its words and for names and a list that aren't shown there; now nothing is cut, the light falls off evenly to the right on the computer, v1015.
  - [x] The Wrap's song begins about five seconds earlier and softer, and its drops land: the first when your body has grown, the second on the level ups (Marcus, 29 Dec), v1016.
  - [x] The Wrap's plates look better, the house beside them is a real two-story one (6.1 m), and words and picture agree (Marcus, 29 Dec), v1016.
  - [x] Wrapped's timing again, softly and without cuts, level-ups once from January's body (v1082), and chapters to go back to (v1083) (Marcus, 29 Dec).
  - [ ] The Wrap's video still shows a muscle grown, then again from its old colour as it levels up: the same fix there, when he says so.
  - [ ] Somebody without a note can get Mind's guide over the end of their Wrapped: it should wait until it is over.
  - [x] The Wrap cut anew from v1009 (Marcus, 29 Dec: "You had better taste the other day", "nothing's happening", "how would Spotify cut this?"): about three minutes instead of six, "Your Exodia Wrapped 2026" large in the middle first, a day counter with PRs and levels while you grow, names back inside the mind, friends the same to the left and right, the hand beside the words, your twin's full name with the body and a match in % out of what they share, your numbers once more before See you in, v1069.
  - [ ] A part of the Wrap that Marcus hasn't heard on a phone: the song's new start and its quiet while you lock in.
  - [x] The whole song in the Wrap, first second to last, the scenes on its bars and three drops as people in Train Together (Marcus, 29 Dec), `52-song.js`, v1053.
  - [x] On the computer the Wrap's map fills the window, nothing dark at the right or bottom (Marcus, 29 Dec), and See you in 2027 stands alone, v1055.
  - [x] The Wrap's video shows three PRs again, not five, and a swipe on the totals goes on to See you in and Share (found by the night's checks, 29 Dec), v1060. The check of the Wrap has 15 minutes: it plays the whole song.
  - [x] Stopping the brief or the Wrap on the light page leaves the timeline's line and months in sight (found by a clumsy test, 29 Dec), v1056.
  - [x] The brief plays the song from its first second, its waits end on bars and its first big moment (the people, else your body grown) falls on the first drop (Marcus, 29 Dec), v1054.
  - [x] The cars in the Wrap are the current 911 (992, a Turbo S from 2020: no good free model of the 2025 facelift was found) in silver, and the letters on the plates look cast (Marcus, 29 Dec: "The Porsches should be 911 newest one in silver", "the text could be better on the plates"), v1078.
  - [x] Cars first, then tanks, then the marble temple, each with its weight, the tonnes counting up by what landed; deep dish plates in machined steel, 450 by 50 mm, the first one turning in front of you, and a steel that rings longer (Marcus, 29 Dec: "drop some cars and you see the ton doesn't even go up fast enough, and then start dropping tanks"), v1075. How the steel sounds only his ears can say.
  - [x] The temple in the Wrap from 358 t however tall the plates stand (Marcus, 29 Dec: "Hopefully the plates are taller than the tanks"; the height rule of v1071 is gone), v1072.
  - [x] A Greek marble temple (from 358 t) and a new tank (52 t) in the Wrap, real enough for a new game (Marcus, 29 Dec), v1070.
  - [x] The Wrap's plates don't lag, are heard and fall one by one as in v1009; tanks, all of them, instead of the house (Marcus, 29 Dec), v1063.
  - [x] The Wrap's plates and what you lifted look, land and sound real, in one scene: 3D models instead of drawings, steel that clangs, nothing points at you (Marcus, 29 Dec: "they look like toys"), v1039.
  - [x] What you lifted this year as something that weighs it, true to scale beside you: a car, a boat, a tank, a house (Marcus, 29 Dec), `50-weighs.js`, v1016.
  - [ ] Before the link is posted in public: a name someone already has still opens their log for anyone who types it (`/api/name`). Asked Marcus 28 Dec.
  - [x] Big text on the computer, at the right of the figure and clear of the timeline, about 70 px on a 1920 screen, larger on a larger one (Marcus, 28 Dec), v993; the phone as it was.
  - [x] A build-up (Marcus, 28 Dec: "it's not a build-up"): your year first, then who, what and where, then the day you locked in, then the PRs up to the biggest, the levels up to the highest, and Exodia; nothing goes back in time after a high point, v995 (`wrapHigh()`).
  - [x] The Earth turns through your whole year behind the 2026 (Marcus, 28 Dec: "when it begins, maybe, … show the earth spinning thing"): three turns from 1 January to today, the light moving with the seasons, v997. It comes back only for your trips and your twin.
  - [x] A blue 20 kg plate for each day you trained stacks up beside your own figure (Marcus, 28 Dec: "stacking 20 kg plates … next to the house or a car or something, or a human being, yeah, or yourself"), 45 cm across and 55 mm thick as a real one; past you the view goes back to a house 7,2 m high. `public/js/48-plates.js`, v999.
  - [x] "One more thing", "You have a twin", then the two of you out of dust (Marcus, 28 Dec: "it really needs to like get ready or something, and then you see your twin … one more thing, you have a twin"), v1000.
  - [x] Your twin's first and last name, large, at the reveal itself and under the two of you (Marcus, 29 Dec: "say his first name and last name at the reveal"), `twinName()`, v1020.
  - [x] A signal like a nerve firing runs over the Earth from your town to your twin's, hits it on the beat, then the name and the body (Marcus, 28 Dec: "show a line from his location to mine", 29 Dec: "show before you reveal the twin … neurons firing … Colliding and boom"), `wrapSignal()` in `46-wrap.js`, v1078. It took the place of the slow way back over the Earth (v1035). Where: the area your twin shows you, else your own note "My twin trains in …" (`twinPlace()`); without either it is left out.
  - [ ] Asking friends "Show your friends where you train?" (`51-area.js`, feature `area`): built, closed. Needs its part of the server live, then Marcus's look and his Launch in Admin, before New Year's Eve. The map calls Liljeholmskajen Liljeholmen.
  - [x] The button is gone, "Your Wrapped 2026" is a line of text again and always shimmers; the brief's line shimmers until you have opened that one, each part of the day (Marcus, 29 Dec: "Take it back"), v1062.
  - [x] (taken back in v1062) The way into the Wrap on Home is a button with a play sign, "See your Wrapped 2026"; one arrow left (the brief's), sharing only at the end of the Wrap (Marcus, 29 Dec: "Does it look clickable?"), v1022.
  - [x] Once you have had them, the lines on Home say only "Your Wrapped 2026" and "Evening brief", without "again" (Marcus, 29 Dec), v1018.
  - [x] The year's hours in the Wrap as one number, without "About" (Marcus, 29 Dec: "don't say about. It diminishes the feeling"): each day's own time, your average where there is none (`wrapHours()`), v1047.
  - [x] What was lifted but never logged counts in the tonnes, on Marcus's user only (Marcus, 29 Dec: "Spread that over the other months so that my wrapped looks is proportionate"): accessories by their minutes, training days from before the log (`tonsRule()` in `02-history.js`, held by `tools/tons-check.cjs`). Counts since v1063 by his own weights (`TONS_OWN`), a day that says what it was as that kind of day; his exact numbers are in Cloudflare since v1107 (30 Dec) and reach his app the next time he opens it; not yet seen on his phone.
  - [x] Where the year's tonnes come from, under the total over the calendar, for Marcus only (Marcus, 29 Dec: "I've not seen … the calculation"): `tonsWhy()`, v1068.
  - [x] "Play your Wrapped 2026 again" stays warm: light that breathes behind it and a sheen over the words, before and after you have had it (Marcus, 28 Dec: "glowing, warm, shimmering"), v994.
  - [x] Into the brain, looking for something, past a few notes and along a link to the note of your trip, and the Earth opens there (Marcus, 28 Dec: "have it go inside the brain to look for something and look for a connection, and then it shoots off to the next thing"), once in the whole Wrap, v1001.
  - [x] Exodia's versions, only on Marcus's user (Marcus, 28 Dec: "we hit 1,000 … really feel like it's personal somehow"): one point of light for each, together they become its hand and turn blue, with the real days from 1 November to v1000 on 28 December; `public/js/49-built.js`, v1002. Marcus wasn't sure about it: waits for a look.
  - [x] The days beside the versions keep counting after v1000 (they stood still at 58), v1008.
  - [x] The real Exodia hit in the Wrap (Marcus, 28 Dec: "why don't you use the Exodia animation … show that calendar and the boom, the Exodia emoji becoming blue and the whole bars filled"): the calendar comes up, the hand opens with its bars, the blue, then how many times this year (`playFist(told)`), v998.
  - [x] On the computer "You hit Exodia" no longer lies over the open calendar for a moment (seen in the check of 28 Dec), v1003.
  - [x] The other big moments once each where they fit (Marcus, 28 Dec: "all our heaviest, coolest animations … as long as they make sense"): the sand at the song, the metal at the level ups, the smoke into the brain, and at "See you in 2027" the whole brain sparkles like Paris, never a muscle, v1007.
  - [x] The Wrap tighter, so nothing is milked (Marcus, 28 Dec: "Sometimes don't overdo it … he's not milking it"): without the biggest month and "PRs in that time", two level ups instead of three, shorter pauses; about 25 s less in the check, v1006.
  - [x] What someone without notes sees (Marcus, 28 Dec: "for those who don't have anything in their brain"): every day you trained lights up in the brain, a line between the days with the same friend, Paris light at the biggest PR; with fewer than 8 days, the first lift and "This was only the beginning". Play both in the Developer list. v1005.
  - [x] The day it changed (Marcus, 28 Dec: "find the day and say on this day something happened and then next text ypu locked in show the prs comog in amd how thy got more consistent and that launch hanzimmer is a good spund for that"): `wrapTurn()` finds the biggest step up in days a week (eight weeks before and after a training day, at least one day a week more), else the scene is left out; the sound is made out of tones and noise (`launchOn`), v984.
  - [x] Your friends' Wrapped at the end of yours (Marcus, 29 Dec: "by the end of rap, you can see like your friends rapped, but maybe not the sensitive parts"): their faces, a tap plays theirs (`52-wrap-friends.js`), v1034.
  - [x] Friends' faces even, in the ring of their year; a friend's Wrapped from their page; friends' and Share from Mind (Marcus, 29 Dec), v1066. The days in friends' rings come with the server part (branch claude/project-thread-ufkdc8).
- [x] Wrapped's counting screen: training days and tonnes together, both large, never "of N days"; a friend's too (v1078)
  - [x] His own song where the Wrapped shows how much stronger you became: PRs on its bars, its drop on the first level up (Marcus, 29 Dec), v1077. Added with + on the Music page; `STRONG` in `52-song.js`, `tools/strong-check.cjs`.
  - [x] All vehicles together, tonnes large, you beside the plates, clangs from real gym weights (Marcus, 29 Dec), v1089. Only his ears can judge the sound.
  - [x] It stayed out of the Wrapped on his iPhone, demo failed (Marcus, 29 Dec), v1081: an iPhone never says a silent player is ready; the song is now read into memory. Only his iPhone proves it.
  - [ ] That song on all his devices by itself, once the server lets the file in (his ask, 29 Dec).
  - [x] A friend's Wrapped plays by the same scenes as yours (Marcus, 29 Dec), v1076. Days, tonnes, plates, sessions and who they trained with show once the server part is live (branch claude/project-thread-ufkdc8).
  - [x] The Wrapped ends in Mind with Wrapped 2026 open beside the brain: faces, Share, Play again (Marcus, 29 Dec), v1074.
  - [x] Your own icon is one letter, whoever else starts with it (Marcus, 29 Dec), v1073.
  - [x] Plates and what they weigh in a friend's Wrapped, their own figure beside them, v1050. Shown once the server sends the two sums (branch claude/project-thread-ufkdc8, night queue).
- [ ] **Friends.** See a friend from the top of Home without it getting in the way: tap to open their Exodia (recovery, strength, recent days), one tap back to yours.
- [ ] **Training program.** Programs inside Exodia (plan days and weeks, follow along, log against them).
- [ ] **Apple Health.** Connect to the Health app (workouts, steps, bodyweight in; training out).
- [ ] **Second Brain.** Inside Exodia (21 Dec): notes go in through the normal box; tap the head and the brain and spinal cord show, notes stored by real brain region. A zoomable universe for thoughts, notes and what you consume; one box files a note in the right place, search finds it faster than Notes. Full spec: `docs/second-brain.md`.
- [x] **The styling sorted by feature, dead rules out (yes on 26 Dec), v831.** `styles.css` (3,000 lines) is 15 files in `styles/`, joined for the app by `tools/css-join.cjs`; 86 names nothing used and 283 settings a later rule undid are gone. Every element of every page the checks open is the same as before, light and dark, phone and computer. Held by `tools/css-check.cjs`; what a change can break: `tools/used.cjs`.
- [ ] **Seal off the shared pieces one by one, the note box first (yes on 26 Dec).** Other files use it only through a clear way in. After the notes move (v829).
- [ ] **Title strip hidden on the computer: two of his rules of 29 Nov have been off since 30 Nov (found 26 Dec).** One bracket too many made the browser skip them: the sidebar in the page colour behind the window buttons, and the red pill under the strip. The × of the full screen figure is back in v831, placed as he asked on 26 Dec. The rest stays off, nearly invisible. It stands in `git show b320706:public/styles.css`, line 2632.
- [x] **Everything looked through in dark mode (26 Dec), v827, dark mode in Dev.** Light colours written straight into the stylesheets have names with a dark twin in `theme.css`; the dark page starts dark (`index.html`). The light page is the same to the pixel. Held by `tools/dark-check.cjs` (light beside dark, from the pictures).
- [x] **A slow start can throw "auraNameFit is not defined" (26 Dec, found while testing).** `fitNames` in `11-dock.js` can run before `13-friends.js` is there. Done in v843: it waits until that file is there.
- [x] **The Notes page goes, all it did is in the brain (26 Dec), v829, betas `brain` and `notes`.** `33-mind.js`, held by `tools/mind-check.cjs`: every note newest first, finding, everything about someone or somewhere, lines between notes, done, watching them grow; the old address, the menu, a tapped note, a question and the brief all open the brain.
- [x] **Writing a note works the same on a training day, in the brain and everywhere (26 Dec), v829.** `noteActs()` under every note; a day's note is in the brain too, under Body.
- [x] **While you write or speak, it suggests where the note goes; a tap picks another place (26 Dec), v829.** `placeGoes()` and `placePicks()`.
- [ ] **The suggestion while you speak: check on a real iPhone (26 Dec).** The tests make up the recording; the iPhone must let Exodia hear the first part while it still records.
- [x] **The body turns with far less work for the phone (26 Dec), v823.** Muscle parts hidden behind others are no longer worked out; the same to the pixel (`stillMats` in `body3d.js`, held by `tools/still-check.cjs`). Only his iPhone shows how smooth it feels.
- [x] **Scrolling beside the body no longer stops its spin (yes on 26 Dec), v823.** Letting go carefully still does (`tools/letgo-check.cjs`).
- [x] **The Exodia 2.0 pill itself says Update, nothing beside it (26 Dec), v823.** `modelButton` in `11-dock.js`.
- [x] **The morning brief as a normal page, with the Map button on a trip that comes back (26 Dec), v823, beta `morning`.** `#/brief`, the rows of Notes.
- [x] **One checkbox on every to-do (26 Dec), v823, beta `notes`.** `noteTick()` in `17b-notes.js`, held by `tools/tick-check.cjs`.
- [x] **The lock beside a note shows on the dark page (26 Dec), v823, beta `notes`.**
- [x] **A house instead of the weight on the way back from Mind and the map (26 Dec), v813, betas `brain` and `earth`.** The same `ICONS.home` as at the top of the page, drawn as thin as the icons beside it (`26-doors.js`).
- [ ] **A swipe that begins on a dotted word does not turn the page (26 Dec, found by a test, not asked).** On a page with notes a finger starting on To do or a day under a note goes nowhere; `17e-made.js` keeps that touch. Ask Marcus before changing it.
- [x] **One word at a time in the Exodia 2.0 pill on the dark page (26 Dec), v828.** Since v823 the name showed through Update there. Held by `tools/update-check.cjs`.
- [x] **Tapping Exodia 2.0 updates at once and says so (26 Dec), v825.** With its card open a tap only closed the card and looked for nothing; while it looked or downloaded nothing showed. Now every tap looks and the pill itself says Checking, Updating, Updated, Newest, Offline or Try again (`updateFromPill` in 12-shell.js, held by `tools/update-check.cjs`).
- [ ] **Tapping Exodia 2.0: check on a real iPhone (26 Dec).** The tests use Chrome's service worker, not Safari's.
- [x] **Train together: who, when, what (14 Nov, yes on 26 Dec), v808.** The days are one row under the headline, today first (`whenStrip` in 13-friends.js; the big calendar at the bottom is gone). A tap on a friend says "added" with Undo in the headline's row (`addedStatus`); the server holds an invite to a sent plan for 10 s (`UNDO_WAIT`), so a wrong tap tells nobody. Held by `tools/plan-check.cjs`.
- [x] **Swipe to look around inside the brain, and a clearer Memories (26 Dec), v824, beta `brain`.** The finger comes on top of where the phone points (`insideSwipe` in 29-inside.js); held still 0.3 s and then pushed it walks. Memories glows through the part before it (`uIn` in brain3d.js) and a tap on the glow picks it. The feel of it only a real iPhone shows.
- [x] **Inside the brain a tap on the part itself picks it, not only its text (25 Dec), v800, beta `brain`.** `insideSection` in 29-inside.js, held by `tools/inside-check.cjs`.
- [x] **The brain's Training is called Movement (25 Dec), v800, beta `brain`.** Its id stays `training`; a pasted list may still say "Training:".
- [x] **The brain with a mouse (25 Dec), v801, beta `brain`.** Resting on a part or a note in the list unfolds it and flies there, outside and inside (`30-hover.js`, held by `tools/hover-check.cjs`); swiping between parts inside does it on the phone.
- [x] **Editing a note like Apple's Notes (25 Dec), v804, beta `notes`.** One way of writing on the notes page, in the calendar, on the map and in the brain (`17h-write.js`, held by `tools/write-check.cjs`): Enter is a new line, lists go on, Aa bigger, B bold, + a picture in the note you are in, the box says which note, saved while you type.
- [x] **One editing box everywhere (26 Dec), v807.** A training day's note is written where it stands, like any note (`dayPart` in `17h-write.js`, held by `tools/daynote-check.cjs`); same chip, x and buttons in the box; pictures in it and the same words in the mind (beta `notes`); Move and Fix spelling under a note in the brain (beta `brain`).
- [ ] **Writing in a note: check on a real iPhone (25 Dec).** The keyboard is made up in the tests: the row of buttons on top of it, and the line you write on staying above it.
- [x] **Movement, not Body, and the spine joined to the green part (Marcus, 26 Dec), v841, beta `brain`.** Its id stays `training`. The cord starts in the cerebellum: `TOP` and `ROOT` in `brain3d.js`, the first stretch in `inside3d.js`; the dots are the same. Held by `tools/zones-check.cjs`.
- [x] **Three matching zones on each side of the brain, every kind of note in one place (Marcus's yes, 26 Dec), v809, beta `brain`.** Left: Projects (front), To do (top), Finds (temple and back). Right, the same shapes mirrored: Ideas, Thoughts, People. Deep inside: Memories (hippocampus). By the spine: Body (training, sleep, food, pain), instead of Movement; its id stays `training`. Where an unsorted note goes: `plainPlace` and `sortNote` in 17b-notes.js. Older notes moved once (`notesToZones`). Held by `tools/zones-check.cjs`.
- [x] **Memories come back now and then (25 Dec, yes on 26 Dec), v805, betas `brain` and `notes`.** Every third day at most, one picture or note at least 30 days old at the top of Mind (`31-memory.js`, held by `tools/memory-check.cjs`). Cloudflare's AI reads what and when a picture is from, never a locked note's; the camera's own day is read on the phone.
- [ ] **Reading pictures: check it on the real AI (26 Dec).** The tests make up its answer: add an old picture to a note and see that the words fit.
- [x] **Zoom into a memory and its picture in the brain (25 Dec), v805.** Tap its words: you fly to its place. Tap the picture: it opens large, two fingers zoom.
- [ ] **Pictures: how many fit (25 Dec).** Workers KV free: 1 GB in all, 1,000 saves a day, shared by everyone. A smaller size would fit about three times as many.
- [x] **A morning brief, first version (25 Dec, yes on 26 Dec), v810, beta `morning`.** "Morning brief" beside the date on Home: what to do today, one memory a day (a picture, a note about an old day, an old note, or a day you trained), moving sand behind it. No AI, never a locked note, no songs yet (`32-brief.js`, held by `tools/brief-check.cjs`).
- [ ] **Music with Spotify and new sand (28 Dec), v916, beta `music`, Marcus only.** `41-music.js`, `sand.js` on the graphics chip. Open: he makes the app in Spotify's dashboard and pastes its Client ID; the way back from Spotify into the Home Screen app, the sand's speed and the file picker are only proven on his iPhone. The sand moves to songs played in Exodia, his own files kept on the phone (his no to the microphone, 28 Dec); to Spotify's own sound it can't: locked, and against its rules.
- [ ] **Roadmap: Spotify in Exodia for everyone (Marcus, 28 Dec: "add it to road map").** Needs Spotify's Business tier: a registered business and Spotify's approval. Until then the owner of the app and at most five others.
- [ ] **Mind, later: songs not heard in a while, the sand moving to them (25 Dec).** Pictures first, songs after. The sand is kept in `public/sand.js`.

## To do (Claude)

- [ ] **The icons always showing (Marcus, 1 Jan: "like it's always like it's open, the sidebar … you see what page you're on in a clean, liquidy way").** Shown to him as pictures first, not built.

- **v1132 went out before every check was done** (Marcus, 30 Dec: "Just get it out there"): `strong` (blocked, chapters, mouse) and `screens`. Also not run on it: `find`, `hand`, `login`, `projects`, `read`, `steps`, `timeline`. Run them all at night, then `node tools/touches.cjs`.- [ ] **On a slow first visit two errors at start-up** ("render is not defined", "lastUserAt is not defined"): a timer runs before the last files are in. The page opened as it should after it (seen once, live, 30 Dec).
- **v1143 went to everyone on the quick checks** (Marcus, 30 Dec: "Go, friends. So don't wait. Do it"): what wasn't run stands under `unfinished` in `tools/passed.json`. Run those at night too.
- [ ] **Measure which check runs which line again:** `node tools/touches.cjs` (stopped halfway on 30 Dec to release sooner).
- [ ] **Look on a real iPhone: Done in the calendar right after opening a note.** On a slow machine a tap in the first half second after opening missed Done; a moment later it works (30 Dec).
- [ ] **Notes on all of someone's devices, for everyone but Marcus.** Closed (feature `notesync`) while a typed name still opens a log: until then their notes and pictures stay on the device they were written on (30 Dec). Open it only once names open no logs (`logindoor` or `nameask`).

- [ ] Log in with Google or an email and a code (Marcus, 28 and 29 Dec), `53-login`. Built, off for everyone. Next: Marcus makes the Google key, connects the Gmail for codes in Settings, tries it, then Launch `login` in Admin: new people log in first, who has an account notices nothing. Names of logs without a login: "Is this you?" on the devices that are in, only Yes opens it (his yes, 29 Dec; v1064, `nameask` in Admin, off until he launches it; needs no Google key).

- [ ] **Mind a little less sharp when a phone drops frames (28 Dec): waits for Marcus's yes**, it changes how the brain looks. Built and tested: more than 1 picture in 30 late for eight seconds takes the sharpness from 2 to 1.5 to 1.25.
- [ ] **Half of Home blinked black on the iPhone (28 Dec, on v917).** Not reproduced: 1,800 pictures of Home, Mind, inside and back in Chrome show none. Since v973 the phone counts how often its graphics were taken away: `lost` in /api/pace. Look there first.


- [ ] **What Marcus writes for Exodia in his own notes lands on this list by itself (28 Dec).** Built: `/api/wishes` and `tools/wishes.cjs`, for the round at night. He said yes to its read-only key (28 Dec). Goes live with the round at night. Only the wish itself is written here, never a name, a place or anything private.
- **Taps a little slower than in v780** (measured by itself, stops a version from 50 ms): Quick add 23 ms, Edit a day 42 ms, Home to Trends 29 ms, A day in Trends 38 ms.
- [x] **Lifts gone after adding to a workout (27 Dec), v907.** The best lifts typed at the start had no line in the log; the AI could replace, remove or move them for a note that only added something; Undo was gone after a reload. All three put right, held by `clumsy`. What happened to the one it was reported for is not proven: the `commands` table can say.
- [ ] **That friend's three lifts back (27 Dec).** Needs the live database, which a cloud session can't reach: read `commands` and `sessions` first, then ask Marcus before writing.
- [ ] **No sound in Aura (27 Dec), v905.** Not reproduced: it plays in Chrome's and Safari's engine in the cloud. The server sent the song only whole, an iPhone asks for pieces; it gives pieces now (`/api/aura-song`, `tools/song-check.cjs`). Open until Marcus hears it on his phone; if not: do the figures move while it is silent?

- [x] **A note from a screenshot: one time on it, Delete for the whole note with Undo, a tree drawn as branches (Marcus, 26 Dec), v865, betas `brain` and `notes`.** Held by `tools/tree-check.cjs` and `tools/away-check.cjs`.
- [ ] **A tree in a picture: check it on the real AI (26 Dec).** The tests make up its answer: tap Draw as branches on a note with a real tree.
- [x] **The open dot is the title of the notes in Mind, the same list with the line to drag outside and inside (Marcus, 26 Dec), v863, beta `brain`.** Held by `tools/same-check.cjs`.
- [x] **Light blasts along the line between linked notes, and the lines stay inside the head (Marcus, 26 Dec), v862, beta `brain`.** Held by `tools/travel-check.cjs`.
- [x] **A clear way from place to place inside the mind, also with the phone steering (Marcus, 26 Dec), v861, beta `brain`.**
- [x] **Mind with a mouse: names on the head, To do scrolls right there, a linked note is a row to tap (Marcus, 26 Dec), v859, beta `brain`.** Held by `tools/hover-check.cjs`.
- [x] **Swiping between zones inside shows each one whole (Marcus, 26 Dec), v856, beta `brain`.** Held by `tools/whole-check.cjs`.
- [ ] **Turning with the phone inside, and the keyboard over the list in there: check on a real iPhone (26 Dec).**
- [x] **No brain part says left or right (Marcus, 26 Dec), v879, beta `brain`.** He saw "Left temporal lobe" on two sides: that was a version before v860, which had both the words and the brain coming by twice. Held by `tools/zones-check.cjs`.
- [x] **Every kind of note in one direction in the brain (Marcus, 26 Dec), v860, beta `brain`.** Inside, one turn of the phone was two of the brain, so To do and People came by twice; now one is one. Projects straight ahead, To do, Finds and Memories left, Ideas and People right, Thoughts behind, Movement below. Only a real iPhone shows how turning feels.
- [x] **You come in looking at Projects, and a button goes back there (Marcus, 26 Dec), v860.**
- [x] **Someone without notes: zones dim until something is in them, examples to tap (Marcus, 26 Dec), v860.**
- [x] **The mind explained step by step, the ? above the hand (Marcus, 26 Dec), v860.** Follows the app by itself.
- [ ] **Thoughts never get their names by their dots (found 26 Dec, not asked).** `27-rooms.js` still skips part 5, which was the body before v809.

- [x] **Exodia 2.0 says when it has updated (26 Dec), v825.** Updating… and Updated stand in the pill itself.
- [x] **Nothing changes without Marcus knowing (26 Dec).** Rule 2 in CLAUDE.md (the old one from November was thrown out in a tidy-up on 28 Nov), `rules` in check.sh holds what the numbers mean, and from v815 every version says in `tools/asked.json` what he asked for and what else changed, or Cloudflare refuses it.
- [x] **The % is in `tools/rules-check.cjs` (26 Dec), v812.**
- [x] **Strength levels count reps, as now (his answer "Now", 26 Dec, read as option B).** Stays as it has been since v488.
- [x] **Only the checks a change needs (26 Dec: "we don't want to do useless checks").** `node tools/pick.cjs` picks them from what Chrome measured (`tools/touches.json`), then one round of thinking, written down; everything only as `sh tools/check.sh all`, when he asks for a full system check. How: CLAUDE.md, step 4.
- [x] **The speed check reads "Edit a day" too slow (26 Dec).** What looks slower is timed once more with the two pages opened the other way round, and both count the same. The limits are the same.
- [x] **145 x 1, his best single, read 98% (26 Dec, his screenshot), v812.** v704 (5 Dec, the 248% fix) had put a best estimate, RPE included, above the real single he asked for on 8 Nov (v351). The single is the bar again unless sets for reps show over 10% more; still never over 100% without a PR. Held by tools/percent-check.cjs.
- [x] **Last time's sets in grey under a lift, a tap logs one (14 and 16 Nov, yes on 26 Dec), v811.** Only today, in the same row, so nothing moves; + takes the next one. `liftRows` in 03-days.js, `tapLast` in 18-actions.js, held by `tools/last-check.cjs`. Quick add still puts the warm-ups in at once with the weight ready to type (v469, 28 Nov).
- [x] **Admin's Dev button does nothing, and its menu is confusing (25 Dec), v803.** The light/dark switches listened for the same mark (`data-dev`) as the button and ate its tap since v765. Dev now opens only the developer list (`devPanel` in 07-admin.js), dark mode is one row there, the old unused dev menu and the second Colours button are gone. The tap test now covers Admin and this list.
- [x] **The muscle names form out of dust again (28 Nov, yes on 25 Dec), v802.** Aura in Train together, beside the headline. A // comment had swallowed the drawing since 28 Nov. Grains of one pixel, fitted again in full screen or another width (`auraName` in 13-friends.js), held by `tools/together-check.cjs`.
- [x] **The computer view: soft cuts and text that uses the room (25 Dec), v798.** One way for the whole app (`fitNames` in 11-dock, `.cut` and `[data-sides]` in styles.css): a line that is really too long and a row with more to the side fade out; Train together's headline names as many of the day's muscles as fit (it stopped at three).
- [x] **Tap a linked note in the mind and travel there, so the connection is clear (25 Dec), v799, beta `brain`.** A light runs along the line that is already drawn between the two notes, the head turns with it and comes a little closer, the note you left stays lit until you are nearly there. Links, notes under "more about this", dots and names; from outside and from inside. The words are there at once. `brainTo` in 21-brain.js, `brainTravel` in body3d.js, `insideTravel` in 29-inside.js.
- [ ] **Travelling between notes: check on a real iPhone (25 Dec).** Frames take as long as an ordinary turn to a part here; how smooth the graphics chip draws it only a phone shows.
- [x] **Tapping Exodia 2.0 updates the app, and the pill looks the same on the dark page (25 Dec), v796.** It already updated (8 Dec) but not with its card open, and Update only showed after a redraw; now both. On the dark page the pill had no shape, Update was white and the mind's icon had a circle the globe didn't have. Two update tests hold the tap (tools/update-check.cjs).
- [x] **Dark page: the Strength / Recovery switch, the hands and feet (25 Dec), v794.** The switch had a light track; all switches now take their colours from theme.css (`--switch`, `--switchFull`, `--switchOn`). Hands and feet were drawn in the brain room's black; their lines are light now, and the bones inside (always in the model) are lit. Light page unchanged.
- [x] **The body lagged when spinning on Trends (25 Dec), v794.** After a scroll it stood still while its angle ran on, then jumped about 47 degrees in one picture; now it waits and sets off softly (0.5 degrees at most). By day one drawing pass nobody could see is gone (about 10% less work a picture).
- [x] **Scrolling friends on the computer and phone (25 Dec), v797.** The list in the sidebar and the menu stood still when the mouse or finger was on a name (a style that made every cut-off name keep the scroll). In Train together the row of friends jumped back to the start when you picked someone; it stays, and the mouse can drag it.
- [x] **One dev menu (25 Dec), v797.** The "Dev" row on Home (light / dark, brain card, speed) moved into the Developer list.
- [x] **Colours on the anatomy, full screen (25 Dec), v797.** Developer list: the body opens large with the Colours panel beside it (computer) or under it (phone).
- [x] **Let go carefully and the body stands still until you flick it (30 Nov, again 25 Dec), v797.** The rule was still there, but a last slip of 2 or 3 px counted as a throw, and Strength / Recovery started it again (both also in v793). Held by `tools/letgo-check.cjs`, part of check.sh.
- [x] **The body lags when it turns by itself (25 Dec), v797.** It was drawn 30 times a second on purpose; now 60 (measured in Chrome), back to 30 only on a phone that can't keep up. The brain and cord are no longer drawn on the normal pages while they are off.
- [x] **Nerves, not bones, in the hands and feet (25 Dec), v797.** Dark page and CNS on. Fingers take the forearms' level colour, toes the calves'.
- [x] **Brain and spinal cord off by default, with a clear way to turn it on (25 Dec), v797.** Row "CNS" above Traps with Off/On, and a button on Train together and the opened body. On: tap the brain to go in, beside it to go back. "Nervous system" was cut off in the row on a phone, so the row says CNS (central nervous system).
- [ ] **Spinning on Trends: check on a real iPhone (25 Dec).** The jump is measured and gone in Chrome; how smooth the graphics chip draws it only a phone shows.
- [x] **The line above the box in the mind, found (24 Dec), v793.** It was the open dock's hairline and shadow (styles.css `.dock.open`), drawn over the dark when the box was selected. Reproduced at 1440 with the box focused; gone now. v789's removal of the box's glow was a wrong guess and is undone.
- [x] **Your head opens the mind in Train together wherever you stand in the row, and a colour pass of the dark mind (23 Dec), v792.** Checked 11 states of the dark mind (chips, panel, slash, notes open, being written in, made words) by pixel contrast: all readable; the notes list now reads the dark room's colours too. Earth's own panels and light mode were not gone through one by one.
- [x] **The version beside Exodia 2.0 (23 Dec), v791.** Small grey vNNN next to the name (not on phones under 390 wide; the open panel and the menu still have it), "Update" in clay when a newer one is ready, a tap takes it. The number comes from the phone's own record in the first frame, so nothing shifts.
- [x] **Hover on the mind (23 Dec), v790.** The part under the mouse lifts a little, the rest steps back; computer only, no effect on a finger.
- [x] **Mind fixes and changes (23 Dec), v789.** Keeps spinning while the window is in sight but not active (only a hidden window or a phone left alone rests); "Adding to Yesterday" and the box's other text readable in the dark; the thin line above the box in the mind taken away (glow off in dark glass: Marcus to confirm it is gone on his Mac); Delete leaves the screen in the same frame; a picked part names its most useful notes on their dots; notes show what they are linked to and a tap goes there; dots are picked before the part under them; the whole Home card opens the mind; the head opens the mind in Train together; "Brain" is "Mind" in words only; cut-off lines on the card fade and slide on hover.
- [ ] **The microphone on a real iPhone (23 Dec), v784, everyone since v786.** It asked again and again, and the phone's dot said recording while the box didn't: the mic was kept 2 minutes after every stop. Now it is off when the box stops, and only the tap itself asks (Safari's own code then keeps the Allow 10 minutes after the last use, else 1). It still asks once each time Exodia is opened: WebKit bug 327237, not ours to fix.
- [ ] **Vibrations on iPhone (23 Dec).** v782 laid a label with Safari's switch under every tap: on Marcus's iPhone + on a set and the chart switches lost taps, and a tick was only sometimes felt. Taken out in v783. Never again on real buttons before it is proven on a real iPhone.
- [ ] **Vibrations while scrolling notes, dragging and holding on iPhone (23 Dec).** A page can't: Safari ticks only for a tap. Needs a small iPhone app around Exodia; Marcus decides.
- [x] **+ on a set felt laggy and moved (22 Dec), v776, everyone since v786.** Fast taps were lost: only the first added a set, then the + was a row lower. Now every tap adds one, the + stays in the row it was tapped in, and the number pad waits when it would open under the finger. `tools/plus-check.cjs`.
- [ ] **+ on a set: check on a real iPhone (22 Dec).** The number pad after tapping a + low on the screen can only be proven there.
- [x] **New versions reach everyone silently** (Marcus, 22 Dec, v775, everyone): a very short visit is enough for the next opening to be new, only changed files are downloaded, an open page never mixes two versions, and a notification or Android fetches new versions while Exodia is closed. Not seen on a real iPhone yet.

- [x] **Train together: add a friend's sets after you already have the lift (22 Dec), v771, everyone since v772, also on a friend's page for any day.** The + turned into a tick once you had the lift. It stays while they have more sets than you, and adds only those; yours stay as they are.
- [x] **Every note keeps the town it was written in, unless its words name a place; the phone asks the first time (22 Dec), v764.**
- [x] **A flight in a note opens on the map from the note itself, also in the brain, and the notes Marcus asked for are put in without a paste (22 Dec), v761.**
- [x] **The Earth opens in small steps instead of one long job (22 Dec), v760.** Part of the lag check of the whole app.
- [x] **Notes felt slow (22 Dec lag check), v759.** At a processor slowed 4 times with 160 notes, the longest wait: saving a note about 235 to 65 ms, the first time Notes opens 290 to 200 ms. Same map, same look (pixel for pixel).
- [ ] **tools/anatomy-check.cjs is uneven on slow cloud machines (22 Dec).** "Brain 393: throws" and "nameAt" fail now and then on unchanged code too (v756): it waits fixed times. Make it wait for frames instead.
- [x] **Opening a day, + Set and sending a set faster (22 Dec), v758.** On Home only the day you touch is drawn again; the other closed days stay.

- [x] **"Check the whole app for where stuff feels laggy and fix them" (22 Dec 14:13), v756.** Settings, typing in the box, opening the box and search do less work; looks and behaviour unchanged. The head on Home, Notes and the Earth are measured and with their own sessions.

- [x] **Note examples say nothing (22 Dec: "good food?" alone "doesn't say anything"), v754.** Each has a few quiet words after it (finds your note, saved in To do, stays hidden); a tap on them goes there.
- [x] **Claude can put a note on Marcus's own user (22 Dec), v753.** Asked for in the chat ("you add it"). Private: the repo holds only a salted hash.
- [x] **Travels on the Earth (22 Dec), v751, beta `earth`.** A flight or a place in a note becomes a line or a dot on the globe; tap it for the dates, flights, notes, training and light of those days. Many flights: paste them, one a line. Two fingers come closer. "Remember where you are" in Settings, off from the start, saves only the town, only on the device.
- [x] **A small Earth where it matters (22 Dec), v751.** By the calendar, on the notes page, and on notes and days that have a place.
- [ ] Flights read from a booking email or a boarding pass picture: not built.
- [x] **One calendar for everything (22 Dec), v746, betas `notes` and `earth`.** Notes and to-dos sit on the training squares (a dot), also to-dos ahead. A day opens with training, notes, to-dos and the sun, each folded or open as you left it. From a note: See the day, or the date over it. The sun of the six weeks before, and the Earth on the note's own minute.
- [x] **Earth, second round (22 Dec), v746.** Sweden glows and the rest steps back, a hairline for the day's path, the year glides under the finger, all words under the globe so nothing meets the camera on top of a phone.
- [x] **Sunlight on a spinning Earth (22 Dec), v744, beta `earth`.** The Earth as glowing dust like the brain, Sweden in clay, the sun where it really is. Turn it to move through the day, drag the year under it to move through the dates: hours of sun, up and down, against today. Hidden: Edit on a day, the date over your notes, or /sun ("/sun 1 june"). Always Stockholm for now.
- [ ] **Earth: check on a real iPhone (22 Dec).** Smooth turning, heat, sideways. Tested here in Chrome and Safari's engine on Linux only.
- [x] **One anatomy (22 Dec), v747, beta `brain`.** The brain is a row in the same anatomy, picked, explained and let go by the muscles' own code. A muscle tapped from inside Training goes out to the body with that muscle and its info. A tap beside is always one step out. Standing rule: one anatomy, one set of mechanics; Strength, Recovery, Train together and the brain are modes of it.
- [x] **The brain is a cloud of light, there from the first frame** (v748, beta brain): no folds, larger in the same head; a still picture of your own head stands on Home until the living one starts in the same pose; the 3D body is built on a background thread for everyone; a tap before it is ready waits in the dark; the owner's phone reports its cold start to /api/pace.
- [x] **The brain adjusts itself when a turn is slow** (v749, beta brain): turning inside the brain is measured on its own, and a slow screen gets slightly fewer pixels there.
- [x] **Brain: taps (22 Dec, v750, beta brain).** Beside = the whole body in the dark with nothing picked, muscles picked there by the shared code, the head leads back in, the cross always goes to the page, left edge swipe = sidebar, a part never closes on a second tap. Cause of the closing: pick() ignored the zoom. Not tried on a real iPhone.
- [x] **The brain on the phone** (22 Dec): separate dots along the folds, the far side hidden; the card is never empty; live smoke; the bar on top follows the dark (v752, beta brain). Open: the bar on a real iPhone
- [x] Hands, tilt, instructions and icon places back as signed off, in the brain and on every page; the bar on top dark only in the brain (Marcus, 22 Dec 14:04) (v755). A phone still has to prove the camera, the motion and the bar.
- [x] The brain's dots: clear space between the parts, denser, different sizes, glitter, stronger light on a tapped part (Marcus, 22 Dec 14:15) (v757).
- [x] **Smoke that swallows you from the centre out, natural, no curtain** (22 Dec, v762, beta brain and earth, owner only)
- [x] **One map: the streets lie on the Earth itself, one smooth zoom from the street to the town, Sweden and the whole Earth; a quick pinch goes to the next distance, a hard one all the way** (22 Dec, v778, beta earth, owner only)
- [ ] **The one zoom on a real iPhone (22 Dec).** How fast the picture is while pinching has only been measured on a cloud machine.
- [x] **Not the town but the exact point with its address, light, so the week's trips can be seen, no lag** (22 Dec, v769, beta earth, owner only)
- [x] **Easy to go between brain, map and lifting log, everything close** (22 Dec, v766, beta brain and earth, owner only)
- [x] **Hands in the brain** (Marcus, 22 Dec, v768, beta `brain`): finger up starts at the brain, open both hands to go in; inside it goes through the parts and a part's notes; two quick pinches lead out to the muscles. A tap on the black changes nothing (it nudged the body). Not yet proven with a real camera.
- [x] **Feeling at home in the brain** (Marcus, 22 Dec, v768, beta `brain`): a note written on Home lights its part of the head once, with its name; the most used notes have a short name by their dot.
- [x] **Paris lighting** (Marcus, 22 Dec, v770, beta `brain`): a to-do done, a new best or an Exodia hit makes that part of the brain sparkle like the Eiffel Tower for five seconds; the cord too for training. A to-do in the brain has Done.
- [x] **One tap on the brain opens the notes** (Marcus, 22 Dec, v770, beta `brain`): from Home, Trends, the anatomy and the list; "Open notes" is gone; a tap beside the brain is the whole body again.
- [x] **Paris lighting only in the brain and the spinal cord** (Marcus, 22 Dec, v773, beta `brain`): after a new best, light also ran out along the nerves over the body on Home; not any more.
- [x] **Step inside the brain** (Marcus, 22 Dec, v774, beta `brain`): an icon in the brain puts you in the middle of it; turn the phone to look around, a finger or real steps to walk, notes keep their compass direction. Open: compass, steps and smoothness on a real iPhone.
- [x] **Glitches in the brain** (Marcus, 23 Dec, v777; the restart of the 3D body for everyone, the rest beta `brain`): the white brain, black on top with white below and no way out, and the top bar in the wrong colour all came from the iPhone taking the graphics away for a moment: the restart crashed. The bar on top now takes its colour from the smoke, in the same movement, and out is a little quicker. Only an iPhone proves the bar.
- [x] **The brain feels right from the first moment (23 Dec), v781, beta `brain`.** The phone films its own brain card once for every version and look (film.js) and plays it from the first frame; the living figure takes over at the same place and speed. It turns on while Home scrolls. The way in and out is quicker and the bar on top sets off with the smoke. The head stands higher, more notes show, and the note at the top of the list is picked: its dot lights and the head turns to it.
- [x] **The 3D body never lags (22 Dec), v745, everyone.** It turns from the first pixel (it waited for 6 and then jumped). Lines nobody could see are no longer drawn (the opened body takes 40% less work, same picture to the pixel). While it moves it is drawn at sharpness 2, at rest at the screen's full 3, without changing the canvas. Opening and closing no longer rebuild the page under it.
- [x] **Pick the brain in the whole body (22 Dec), v745, beta `brain`.** Tap the head: brain, cord and nerves light up, nothing zooms. Tap again, or Open notes, goes in.
- [ ] **Read how v745 runs on the owner's iPhone.** The phone measures frames and touch by itself and sends times only when Exodia is put away: `/api/pace` (n frames, s slow over 25 ms, w slowest, a average, m and r sharpness moving and at rest).
- [x] **The brain, second round (22 Dec), v743, beta `brain`.** The way in no longer waits for anything heavy: smoke (two still pictures, moved by the graphics) covers the screen first. Glowing dust instead of painted parts, the spinal cord runs the whole way down, signals always flow (also on Home's card), one part at a time under the brain (swipe or tap), a fixed dot per note with lines to what it goes with, drawn while you type. Work is now Projects (front, clay), To do is the motor cortex. A list pasted with "Notes" on the first line becomes one note a line.
- [ ] **Brain: check v743 on a real iPhone (22 Dec).** The first tap, the bar on top going dark, swiping under the brain, heat after a few minutes. Tested here only in Chrome and Safari's engine on Linux.
- [x] **Clumsy-human fixes for the whole app (22 Dec), v741.** Marcus said Yes. Double tap never presses what just came up; one dead sync no longer stops all syncing; a recording, pasted training, a new person's first screen, a day's name and cardio numbers survive the app closing; past midnight the app moves to the new day; another device's change never moves the lift under the box you're typing in; "100kg" counts as 100; See how you grew follows an edited set; Trends opens faster on a long log.
- [x] **Ask when a typed kg looks wrong (22 Dec), v742, everyone since v786.** 1025 instead of 102.5 is saved as typed, then Exodia asks: Yes, or Make it 102.5. No PR until answered. Asks only above 1.5 times your best (and 20 kg over). On Marcus's whole log it would have asked twice in 276. Spoken notes: the server still cuts a weight over 1000 kg to 1000 (changing that reaches everyone, so it needs a Yes), so there the button is Change it.
- [x] **Notes in the box (22 Dec), v740, beta `notes`: only Marcus until launched.** The box tells a note from training; N and space, L and space, /note, /lock; finds, dates, spelling, a map; one list with the brain, kept on that device only.
- [ ] **Notes: check on the phone (22 Dec).** Typing, saying a note and the keyboard are not tried on a real iPhone yet.
- [x] **The Brain card did not show on the phone (22 Dec), v739.** The first open after an update still runs the old version (the second has the new one; tapping Exodia 2.0 in the box takes it at once). The card also stayed away without body numbers or when the 3D body failed: now it always stays and says what it needs.
- [x] **What confuses people (22 Dec), v738.** Bodyweight 3x8 is sets, any other lift stays kg x reps (squat 5x5 = 5 kg x 5, Marcus). Accessories start at 30 min only with gym lifts. Questions about the app answered in the box. One Quick add on day one. Welcome: Done keeps 80 kg, 180 cm, 30 years. Slow internet no longer loads the app twice.
- [x] **e1RM everywhere the number is an estimate (22 Dec), v738.** 1RM stays for a real single.
- [ ] **Try idiomorph (22 Dec):** change the page in place instead of rebuilding it. Trial: 97 to 100% of the page kept, not slower. Needs a full test round.
- [x] **The brain in the 3D body (21-22 Dec), v737, beta `brain`: only Marcus until launched.** Card on Home, tap the head to go in, notes typed or said in there are filed in their part and kept on that device only. Lock, delete with Undo, Dev menu on top of Home (light or dark, speed).
- [ ] **Brain: check on the phone (22 Dec).** Smooth on a real iPhone? Dev on top of Home, Speed, says how the last way in ran. Tested here in Chrome only, first way in had 2 of 134 frames over 25 ms at a processor slowed 4 times, after that none.
- [ ] **Brain: notes on every device.** Needs a decision on syncing them.
- [x] **Other duplicate names, not only Walk (21 Dec), v736.** Lifts spelled two ways join on each device's next sync (RENAMED + liftKey in 01-core; every set kept), movement has one name everywhere (movementName in 02-history), moved days and imports keep the activity's name, search finds every name. Left apart on purpose: names that can mean two lifts (Dumbbell Press, Row, Curl).
- [x] **Logging reliability, clumsy-human tests (21 Dec), v734.** Found 7 problems by tapping around like a hurried person (GIFs in the project files); Marcus said Yes to all. A note landing no longer takes the cursor from a set box or moves it; a note sent to the AI is kept on the phone and sent again after the app closes; typed text survives the app closing; bad signal moves to the background after 25 s (retries 5 s, 15 s, 30 s… for a day); double tap on send never starts the mic; double tap on the mic leaves no error; 100*5 reads on the phone. tools/clumsy-check.cjs replays them.
- [x] **/note didn't seem to work (21 Dec), v734.** It saved, but a closed day showed only a NOTE tag: the words show now. "/no" + Enter completes to /note.
- [x] **Hints people can see (21 Dec), v734.** "b" shows Bench Press with a space key in the box; a lift's name and a space offers last time's numbers (tap / Tab); many more examples in the box for everyone.
- [x] **Safari engine for v734 to v736 (22 Dec).** All pass in WebKitGTK 2.52 (Safari's engine on Linux, `apt-get install webkit2gtk-driver`), not on a real iPhone.
- [ ] **Next level per lift (6 Dec, Marcus, build with him at the computer).** For each lift, show the next strength level and what it takes (kg × reps to reach it), in the spots where lifts and levels show.
- [x] **Hand turning still choppy after v688 (2 Dec), v691:** camera read moved to a worker (page thread never waits on it); Train together turning fixed; flick easier; cells match rows in full screen.
- [x] **Hand controls the Apple Vision Pro way (2 Dec, asked 4 times), done v692.** Pinch-drag locks to turn or scroll; let go throws it (spin / glide), pinch catches; two-hand pinch zoom; pinch twice resets (Apple: double tap); peace sign kept. Point, fist and open-hand poses removed.
- [x] **Hand mode broke again (2 Dec, late), fixed v693.** Quick turns went 15 degrees, stopped, 15 more: the glide stood still between slow camera frames (32 % of frames in the new test), now a spring that keeps moving (0 %). A pinch lost for 1-2 camera frames no longer lets go. Peace sign works in Train together (it clicked a button that only exists on Trends). Flick works with the other hand in view. Palm tracked instead of fingertips. Pinch picture = the pinching-hand emoji, white.
- [x] **Maybe: Elite colour #EAEAEC with the Silver Surfer finish (2 Dec, his Colours panel try).** He picked #E6D1A3 instead (26 Dec), v890.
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
- [x] **Toggles as an orange underline (14 Nov; Marcus saw the picture 26 Dec: stay as they are):** send Marcus a picture example only (switches with just a clay line under the picked option); don't change the app until he says.
- [ ] **Home logging, easier at the gym (14 Nov, proposal sent, build when Marcus says go).** Today + on Bench copies every set of last time (140, 130… even when he stopped at 130).
- [ ] **Train together, picking and title (14 Nov, Marcus).** Picking itself is done (v493: your figure opens, muscles as a list, Done).
- [ ] **3D body follow-ups (14 Nov).** Live in v465: the approved look (G + strength on shoulders, arms, chest, quads, back, by level), picking on the Book drawing, a woman's figure for female profiles, colour to each muscle's edge, desktop layout fixed, no…
- [ ] **Adam not on People on Exodia (13 Nov):** check in D1 why (list needs a name, at least one logged day, findable, not in "Friends: private names").
- [x] **Show when Exodia runs out (8 Nov; Marcus picked A on 26 Dec), v806:** A days left in the top line, B thin draining line, C bars drain together, D only when opened (date + bar + what to do).
- [ ] **Gym visits (8 Nov):** fill the calendar with every day Marcus was at the gym: Nordic Wellness first (app → Statistik → Senaste aktiviteter: date + gym per visit, monthly counts 2025/2026), then Nordic Performance Center, later Gymet.
- [ ] **Calendar "Show every year" (8 Nov):** each year looks whole but scrolls sideways.
- [ ] **Experiment: pill choice on the first screen (Marcus to judge, 8 Nov):** red pill = start fresh, blue pill = bring your history (Marcus, 8 Nov).
- [ ] **Vibe-coded audit (8 Nov), still open:** fewer eyebrow labels (#2), first screen shows the product with a specific headline (#6/#9), contrast of small grey text (#15), e1RM column lines (#17).
- [ ] **Three big epics (Marcus, 7 Nov 2026: execute perfectly when the time comes; keep through every session switch):**
- [ ] **Health + brain (Marcus's idea, 7 Nov 2026, keep until done).** Behind an **Experimental** switch in Settings, Marcus only at first, nothing loads for others:
- [ ]  Share to Exodia: Android share sheet, and the clearest way on iPhone.
- [ ]  Smoothness pass: find everything that jumps instead of animating.
- [ ]  The "Latest top set" tile on Trends jumps to Home; Return sends after one line on iPhone.
- [ ]  First visit: work on the whole landing experience with Marcus.
- [ ]  Check iPhone voice with friends again; check the fist animation on a real phone.
- [ ]  Once both friends on the shared log have answered "Who's using Exodia on this phone?", delete the SPLIT_PROFILES secret.

## Done (recent)
- v1191 · the body as sharp and round as a good computer can show it (Marcus, 2 Jan: "i want best posibel and never experice lag i have mac m5"): four triangles for every one (`rounder`), and up to twice the screen's sharpness where the computer has just shown that it has the time (`tried`), back to normal for good if it ever falls behind (`tired`), and never while the Wrapped, the brief, Aura or a level-up plays (`bodyStory`). Only his Mac shows how smooth it is. The phone keeps its sharpness; its dark dots along the edges are gone too.
- v1183 · the dark slit in the chest by the armpit (Marcus, 2 Jan): a fold of the chest turns its inside out when it is grown strong; that inside now has the chest's own colour, as the abs had (`vOwn` in `body3d.js`).
- v1172 · the cross and Escape on your own Wrapped go Home; Copy all from a friend stays grey until you tap (`theirs` on the lift, `theirsWait` and `theirsGone` in `03-days`, the grey rows of last time's sets reused); no Trends of yours on a friend's page on the computer (`rightRests`) (Marcus, 2 Jan: "the other things go"). Open: + on one lift of a friend still logs at once.
- v1168 · + in Quick add shows last time in grey until you tap, Note: stays in Mind on a day without training, last year's days show their whole name (Marcus, 2 Jan: "Fix all"). The fourth, "bench felt heavy 105x2", was no fault: the test's stand-in for the AI made that lift up.

- [x] v1160: the phone updates itself (Marcus, 2 Jan): just opened or back after five minutes and not touched yet, the new version loads by itself, once (`justCame` in `12-shell`). Open: only his iPhone shows how it looks there; in Mind it still waits.
- [x] v1163: a pause button in Wrapped and a calmer, longer deadlift (Marcus, 2 Jan). The time comes from the two lifts before it and the end of "You locked in" (`LIFT_SPARED` in `46-wrap.js`), so the drops stay. Only a real iPhone shows how it feels.
- [x] v1160: two other phone menus to try, only on Marcus's user (Marcus, 1 Jan): Developer list, Phone menu: Small sidebar or Bottom bar. `55-menus.js`, `styles/menus.css`. Open: which one he keeps, if any.

- [x] v1157: a shorter menu (Marcus, 1 Jan): search on top, Trends before the brief, one logo in sight; Add your data, Help & feedback, Music, Admin and Mission in Settings. `drawerContent` in `10-ask.js`.
- [x] v1158: Search in the menu is a plain row, not a box (Marcus, 1 Jan: "Just have it look like how it does here in Claude"). Still the field itself: `.searchBox` in `box.css`.

- [x] v1151: a bike ride shows distance and time (Marcus, 1 Jan). `cardioSaid`, `rideBoth`, `RIDE_PACE` (18 km/h) and `RIDE_HARD` (25). Held by `rules` (rides). Running, walking and swimming are as before: "ran 5k" typed still shows only minutes; asked Marcus whether they should work the same.

- [x] v1094: the brief inside the brain on the phone: the light goes down to the words, which stand higher, right under the dot they are about (Marcus, 29 Dec). `insideBrief` in `29-inside.js`. Not yet seen on his iPhone.
- [x] v1084: on the computer the mouse on a lift in a day shows its graph at the right with that day marked, a click keeps it, and the lift is had just beside its name too (Marcus, 29 Dec). `open-trend` in `43-shows.js`, held by `tools/shows-check.cjs`.
- [x] v1044: the cut off glow behind a note in Newest is a thin line in the section's colour, with the section's name
- [x] v1024: every connecting line in Mind one width, 1 px thicker, one solid colour, and ends at the middle of its row
- [x] v1024: Mission, the last row in the menu, opens the hand and "Remember, your best version isn't in here. It's out there." over the whole screen; a tap closes it (Marcus, 29 Dec). `51-mission.js`. Nothing opens it by itself.
- [x] v1022: the dark patches behind names in Mind and inside the brain are gone, the points go quiet only right under the letters
- [x] v1020: a note you open in Mind on the computer opens under its row in the list, never a second time over the head (Marcus, 29 Dec). `42-read.js`: `noteTools`, `dotShow`. Held by `read` and `hover`.
- [x] One round check for Done and one trash can for Delete, for a day and a note; a tap beside finishes both (Marcus, 29 Dec), v1017.
- [x] v1017: Done and Delete in Mind on the phone stood under the list while you write, not seen (found by a test, 29 Dec). `notePad` in notes.css. Not seen on a real iPhone yet.
- [x] v1014: no black behind the list inside the brain, nor behind the notes while typing on the phone (Marcus, 29 Dec): the dust stays there, at a sixth of its light, with no edge at the top or bottom. `makeClear` in brain3d.js, `insideRooms` in 29-inside.js. The black under the list came with v908, the one on the phone with v1011.
- [x] v985: the list in Mind ends above the box while you type (found by a test 28 Dec, Marcus's yes 29 Dec). `--under` in notes.css. Held by `leave`.
- [x] v984: writing in Mind on the phone, the icons no longer lie on Done or the box, no legs behind the buttons (Marcus's picture, 28 Dec). `notePad` in notes.css. Held by `leave`. Not seen on a real iPhone yet.
- [x] **v1008** on the computer the box stands right under the head, the day in the timeline and the globe, also while the head turns (Marcus, 28 Dec: "I told you to center the head, and you didn't center the prompt box"). On Home it stands under the page, between the menu and Trends. `mindMid`, `--boxMid`, held by `line` (also in the quick checks).
- [x] **Elite forearms smooth on the 3D body (28 Dec), v1007.** The insides of the strands take their own colour and the polish there is softer. The white bits on every other Elite muscle went in v1013 (29 Dec); the mirror stays there.
- [x] **What's new opens from every page, as wide as the box (28 Dec), v991.** It was hidden while the panel over the box or the timeline over your body was open, and in Mind on the phone the tools lay over it. `overBox` in `14-render.js`, held by `tools/news-check.cjs`. 🟡 Not seen on Marcus's own devices yet.
- [x] v989: the clay line right of the sets stuck out 3 px under the last set when the next one stood under it in grey (Marcus, 28 Dec). Held by `last`.

- **v987** /note on a day you trained goes to that workout, the box says so first, Today's workout is a choice for any note (Marcus, 28 Dec: "It should be clear that it's going to be added to that"). `lateToDay` in 17b can go once his note of that evening has landed.
- [x] v983: writing in Mind on the phone, the icons no longer lie on Done or the box, no legs behind the buttons (Marcus's picture, 28 Dec). `notePad` in notes.css. Held by `leave`. Not seen on a real iPhone yet.
- [x] v1003: on the computer the figure and the brain show what the mouse is on at once, however quickly it moves; Anatomy has hover too (Marcus, 28 Dec: "No latency"). Held by `hover`. Still open, older than this: the check `read` fails on "resting on the pill shows every place".
- [x] v982: a ride, run or walk alone in the line ("Bike 10") goes from Mind to the training log, as sets did (Marcus, 28 Dec). `movedOnly` in 21-brain.js. Held by `leave`.
- [x] v981: the next set follows your plates on the way up (Marcus, 28 Dec): the first jump from the bar gives the step (40 or 50, a press 20 after it), up to the heaviest ever, in grey and with +; the same weight twice and + repeats it; a tapped grey set has the cursor after its weight. `nextUp` in 03-days.js, held by `last` (tools/last-check.cjs). The number pad after a tap: only a real iPhone shows it.
- [x] v974: the welcome page says who invited you when you come in by a friend's own link (Marcus picked it from three pictures, 28 Dec). `invitedLine` in 13-friends.js, the first name goes along in the link. Held by `clumsy`.

- [x] **Lag in Mind on the iPhone (28 Dec), v973, beta `brain`.** The iPhone said 5 pictures in 100 late in Mind (1 in 100 on 22 Dec): since v907 the brain spins all the time, twice the pictures, and the page was laid out several times for each. `place()` in body3d.js no longer asks for that when the figure is fully open; /api/pace: `m` on a brain row is the brain's own sharpness.
- [x] v971: the Exodia card says what an Exodia is until your first one, then never again (Marcus picked it from three pictures, 28 Dec). `.exoWhat` in 04-exodia-card.js. Held by `clumsy`.
- [x] v970: inside Mind the view moves quicker when you turn or tilt the phone (Marcus, 28 Dec): it follows the hand closely instead of trailing it (`insideTrail`), and sideways it goes 1.4 times as far, as up and down did (`insideWay`, 29-inside.js); a whole turn is still one. Held by `look` and `zones`. Beta `brain`. Only a real iPhone shows how it feels.
- [x] v972: inside Mind the view moves quicker when you turn or tilt the phone (Marcus, 28 Dec): it follows the hand closely instead of trailing it (`insideTrail`), and sideways it goes 1.4 times as far, as up and down did (`insideWay`, 29-inside.js); a whole turn is still one. Held by `look` and `zones`. Beta `brain`. Only a real iPhone shows how it feels.
- [x] v970: someone new on an iPhone hears after their first set how to keep Exodia on the Home Screen (Marcus picked it from three pictures, 28 Dec). `homePill`, `homeSteps` in 14-render.js: Safari and Chrome, never in the app itself, never for people who were here before. Held by `clumsy`.
- [x] v969: Invite someone new on Friends (your wish of 14 Nov): `Send link` shares `/join?by=<handle>`, whoever comes in with it asks to be your friend by itself (`inviteBy`, `askInviter` in 13-friends.js). Works for someone with Public profile on. Held by `clumsy`.
- [x] v968: a link to Exodia sent in a chat shows a picture (`public/share.png`) with the hand and the welcome page's own words (Marcus, 28 Dec: easier for new people). Everyone who gets a link sees it after the night's checks.
- [x] v966: someone who just joined no longer gets the orange "New: steer with your hands" over the box after their first lift (Marcus, 28 Dec: easier for new people). Held by `clumsy`.
- [x] v966: shaking the iPhone brings up no "Undo Typing" once you are done writing or came from another app (`forgetTyping` in 19-inputs.js; Marcus, 28 Dec). Held by `safari`. Only a real iPhone shows whether that was the question that got stuck.
- [x] v965: the mouse on Projects, or any part in Mind, shows exactly what a click shows, drawn by the same code (Marcus, 28 Dec, the fifth time he asked). `partNotes`, `tools/same-hover.cjs`.
- [x] v970: every song is linked to the others and stands under Exodia, Songs, also without the word Exodia or in another part (Marcus, 28 Dec: "why songs not linked"). `songIn()` in `46-projects.js`, held by `tools/projects-check.cjs`
- [x] v964: in Projects a shared name (Exodia) is the main one by itself, its notes under it, Songs with all songs under that; opened, closed, moved and renamed by hand (Marcus, 28 Dec). `46-projects.js`, held by `tools/projects-check.cjs`
- [x] Timeline on the computer: edge to edge, at 75%, no gray zone, the chosen day stands out by itself (Marcus, 28 Dec): `styles/timeline.css`, held by `read`

- [x] **Find anything from the box (Marcus, 28 Dec), beta `notes`.** While a note is written, what fits stands over the box; "/" anywhere makes it a search; what you pick opens where it lives (`45-find.js`, `tools/find-check.cjs`). Open: Cloudflare's AI for what the device can't find (`/api/note-find`, waits for a night).
- [x] v958: a bigger to-do is a project with its steps under it, once, in To do and Newest (Marcus, 28 Dec). `projectOf` (17b), held by `tools/steps-check.cjs`; swapped with Put on top, taken out in Connect
- [x] The head on Home went small after the calendar was open (Marcus, 28 Dec): the size is kept on the overlay, `timeStage` (35), held by `read`
- [x] Timeline: the day's notes and pictures at the top left, and the small Earth when you traveled (Marcus, 28 Dec): `44-corner.js`, held by `read`
- [x] A box you missed flies into Notifications and waits there (Marcus, 28 Dec): `missedLeave`, `MISSED` in 43-missed.js, held by `missed`. A level-up still stays until Done; only its pill swiped away goes there. Marcus to confirm the flight on his iPhone
- [x] Timeline: what you see is switched at the top right, and what stands above it is seen whole when the calendar is open (Marcus, 28 Dec): `timeStage` (35), held by `read`
- [x] Timeline: the day you are on is a wide bar you can click, and less height (Marcus, 28 Dec, v942): `.timePick`, `TIME_PICK` (35), held by `timeline`
- [x] iPhones with Bold Text on show Exodia as thick as everyone else's (Marcus, 28 Dec, v943): `evenText` in `index.html`, held by `even`; only a real iPhone with the setting on shows it for certain
- [x] The wide Exodia 2.0 pill opens the latest changes, the orange card (Marcus, 28 Dec): `pillOpens` (11), `logLatest` (14), held by `news`
- [x] Scrolling sideways on the boxes and the months under the timeline, not only on the strip (Marcus, 28 Dec, v941): `timeScrolls` (35), held by `read`
- [x] The body turns by itself in full screen, and a tap beside it no longer keeps it still on every page after (Marcus, 28 Dec): `doExpand`, `attach` in body3d.js, held by `letgo`. It also keeps turning while a muscle is picked or the mouse rests on its row (Claude's pick after "by default, stuff should be spinning", he has not confirmed it; the way back is `idleSpeed`).
- [x] Curls in the biceps level: pull-up 50%, best curl 30%, row 20% (Marcus, 28 Dec): `SAME_PLACE` (06), held by `next-check` and `rules`
- [x] The body turns by itself in full screen, and a tap beside it no longer keeps it still on every page after (Marcus, 28 Dec): `doExpand`, `attach` in body3d.js, held by `letgo`. Asked him: should it keep turning while a muscle is picked or the mouse rests on its row?
- [x] What the kg beside a lift is for, "+2 kg to Adv." (Marcus, 28 Dec): `muscleWhy` (06)
- [x] The muscle's own level by its name in every view that opens a muscle (Marcus, 28 Dec): `muscleOwn` (06), held by `next-check`
- [x] Quick add in groups, Yours, Push, Pull, Legs, Arms (Marcus picked it from three pictures, 28 Dec): `LIFT_GROUPS`, `liftGroup`, `liftGroupGo` (11)
- [x] All other lifts, A to Z, under the ones that fit while you type or rename a lift (Marcus, 28 Dec): `restHtml` (10), `everyLift` (02)
- [x] The panel over the box can be sized while a lift's name is typed (Marcus, 28 Dec): `.sized` on `.sheet.nameMode`, set by `setSheet`

- v1150 (1 Jan): Trends opens on Total, on the phone and beside Home; a lift you pick stays (`trendList` in 06, graph-check).
- v928 (28 Dec): Total above squat in Trends, by Strength Level's own table for the three together (`totalNow`, `totalRows`, `totalCard` in 06).
- v926 (28 Dec): a lift's graph in Trends is read by dragging or with the mouse; dots on the e1RM line. Held by `tools/graph-check.cjs`. Only a real iPhone shows how it feels.
- [x] v922: training notes are a group of their own inside Movement, `trainingNote` and `inGroups` (17b), held by `tools/read-check.cjs`

- [x] v930 (28 Dec): what you read stays put when the page is drawn again by itself, on every page; held by `tools/stay-check.cjs` (Chrome's engine; a real iPhone still to be seen).
- [x] v931 (28 Dec): Elite's metal keeps its gold in the dark (`uGilt` in body3d.js); the light page is the same to the pixel. Open, also before this version: `metal` fails on a build and a sweep (28%), for the night's checks.
- [x] v933 (28 Dec): the key after a finished word is bigger (`.shortKey` in styles/box.css), a tap on it takes the word. One key shown at a time: space only for a shortcut, tab or tap for a name, where a space is a space ("leg " can still become leg curl).
- [x] v956 (28 Dec): on a computer a new version comes by itself only after ten minutes away; before, every window over Exodia reloaded it (39 versions on 28 Dec). `AWAY_LONG` in 12-shell, held by `updates`.
- Trends on the computer: the chart no longer jumps 40 points when the mouse goes over Total or a lift without a best single (v958, stay-check)
- v921 (28 Dec): a muscle's lifts as bars with their share and the kg to the next level; every lift's own next level under its chart in Trends, opened by a tap on the lift in the muscle. Lifts without a Strength Level table (pause squat, T-bar row and other variants and machines) say so.
- [x] v920: notes, brain and map (Marcus, 28 Dec): read in the middle, a new note flies, Exodia links by itself, Connect, one line of buttons, the box and all places on the map, weeks and calendar under the timeline, hover shows what a click shows, CNS twice opens the Mind, the place of a note from the pill. Held by `tools/read-check.cjs`
- [x] v948: the mouse on a note in Mind reads it in the middle with what it could go with, no click (Marcus, 28 Dec). `readPeek` (42), `tieCould` (17b). Held by `tools/read-check.cjs`
- [x] v951: Trends on the computer: the mouse on a lift, 3M to All, a week, the strength web's two lines or a day in the calendar shows what a click shows (Marcus, 28 Dec). `43-shows.js`, held by `tools/shows-check.cjs`
- [x] v952: the mouse on a note on Home's Mind card or a muscle in Trends' list shows its details at the right, as a click does (Marcus, 28 Dec). `asideRest` (09), held by `tools/shows-check.cjs`
- [x] v953: the mouse on a dot or a name in the brain reads its note in the middle, outside and inside (Marcus, 28 Dec). `dotUnder` (30), `dotRest` (43), held by `tools/hover-check.cjs`
- [x] v954: the mouse on a muscle of the body itself lights it and shows its details (Marcus, 28 Dec). `restMove` in body3d.js, `muscleRests` (43), held by `tools/hover-check.cjs`
- [x] v955: the mouse on a day in the timeline (strip, weeks, calendar) shows that day and the strip stands still (Marcus, 28 Dec). `timePeek` (35), held by `tools/shows-check.cjs`; every kind of tap that shows something now shows it on hover
- v915 (28 Dec): everything is connected through the timeline: the day under the strip, the brain and the map go along, a place or a note's dot brings its day. Only a real iPhone shows how it feels under the finger.
- [x] **A note the brief tells about is in sight on the computer (bug found 29 Dec), v1032, beta `brain`.** Under a long decision tree it stood below the edge of the list: `briefRow` in 37-brief.js; the buttons under it wait until you stop. Held by `tools/brief-check.cjs`.
- [x] **A decision in the brief, one question at a time (Marcus, 28 Dec: "too much text on the screen. I don't know where to read"), v1025, beta `brain`.** Its name, its way as a row of stops the decision moves along, one question with your answer; list and names step back, a step answered with only "?" is passed over. `briefDecide` in 37-brief.js, held by `tools/brief-check.cjs`.
- [x] **No locked note anywhere in the brief (bug found 28 Dec), beta `brain`.** With the notes unlocked the list in Mind and the days of the timeline still showed them: the lock is closed while it plays (`briefLock` in 37-brief.js) and stands as you had it after. Held by `tools/brief-check.cjs`.
- [x] **The line to drag works while the brief plays (Marcus, 28 Dec), v976, beta `brain`.** Over the list in Mind and over the timeline: `briefUnder` in 37-brief.js finds it under the brief, the dragging is the one in 20-gestures. The brief waits while you hold it. Held by `tools/brief-check.cjs`.
- [x] **The brief waits on Home, yesterday and decisions in it, one PR rule for any number of reps (Marcus, 28 Dec), v921.** `briefInvite`, `briefNews`, `briefGrown`, `briefDecide` in 37-brief.js, betas `brain` and `notes`, held by `tools/brief-check.cjs`; PRs and the best set for everyone, held by `best` in `tools/rules-check.cjs`.
- [x] **Black muscles and a squished body in Mind (Marcus, 28 Dec), v914, beta `brain`.** Muscles without a level on that day were painted solid in the dark page's plain colour; now see-through as on every page. The opened body now watches its own room (`ro.observe(over)` in body3d.js), so it is never stretched, and the timeline goes along between the brain and the whole body. New icons for Anatomy and CNS. Held by `tools/timeline-check.cjs` (`whole`). You: say if you like the icons.
- [x] **The cross out of Mind is always there, orange means on (Marcus, 27 Dec), v908, beta `brain`.** Closing the body and opening Mind while it still flew back left the cross away for good (`doExpand` in body3d.js never put `in` back); with the timeline open on a low screen the brief's icon lay on it. In Mind it now waits for no class. Orange only for what is on: the brain icon inside, a locked note's lock; the brief is grey like the rest. Held by `tools/cross-check.cjs`.
- [x] **The brain and the whole body in Mind spin all the way round (Marcus, 27 Dec), v913, beta `brain`.** They went to and fro since v737 (nobody had asked for it); now `idleSpeed` in body3d.js, the turn every figure has. Still at a note, a picked part or muscle, and where you put it down. How smooth it feels on his iPhone is not confirmed.
- [x] **The to-do list in the mind is clean (Marcus, 27 Dec), betas `brain` and `notes`.** An open part says its name and then come its notes. A linked note hangs from its note. A to-do about more days has its checkbox. A note stood twice when Exodia closed before the server's answer came: its own earlier words then counted as another device's (`sent` in 17d-notesync.js); what already stands twice goes as the notes open (`onceOnly` in 17b-notes.js). Held by `tools/tick-check.cjs`.
- ✓ His decision-making tree is a tree he uses: only the tree (old lines became its branches, the screenshot is off the note), a decision is typed in, dragged, or moves on when he answers (v912)
- [x] **Tap an old message for what you can do with it (Marcus, 27 Dec), v910.** Copy, Edit, Put in box, Do it again (`saidBubble` in 06-body.js), the same in the Log, the panel over the box, Feedback and /admin. Do it again is a new message with the day's Undo; not offered for a file or a failed one (that has Try again). Held by `tools/said-check.cjs`.
- [x] **Recovery red is not Advanced red (Marcus, 27 Dec), v907.** Just trained is dusty rose #B9636A and the step after it #E0B0B2 (`--recoveryJustTrained`, `--recoveryRecovering` in theme.css), everywhere recovery shows. Advanced did not change. He can still pick another of the options he was shown.
- [x] **Picking muscles in Train together says what a tap did (Marcus, 27 Dec), v904.** Pick muscles stands beside What to train (`pickLink` in 13-friends.js), not under the invite. Above the list: "Removed chest from workout" with Undo, under it "Select which muscles you want to train" (`pickSays`). A muscle you added yourself goes off for everyone with a second tap (`together.fresh` in `togetherMuscle`, 06); the cross under Planned still works. Several quick taps no longer flip a muscle back. Held by `tools/together-check.cjs`.
- [x] **Mind from Train together is the same Mind (Marcus, 27 Dec), v903, beta `brain`.** Its Strength / Recovery switch lay in Mind and the box was gone. Behind the dark Home takes that page's place (`mindHome` and `underBack` in 21-brain.js), the cross brings it back as you left it. Held by `tools/leave-check.cjs`.
- [x] **Elite is metal from the first frame (Marcus, 27 Dec), v897.** A muscle being built, fading or changing colour lost its finish and stood flat yellow until the animation ended (`vFin` in body3d.js); now the metal goes along (`vMet`, `uMet`), in the dust too, and on the head, hands and feet while they fade. At rest nothing differs, to the pixel. Seen, not changed: the grains of dust take their colour from the wrong muscle (`grp.push` stands there twice in `dustFor`).
- [x] **Home never ends up scrolled down by itself (Marcus, 27 Dec), v896.** The browser's Back gave Home the place of the page you had scrolled (`homeKept` in 19-inputs keeps Home's own); the wheel over the map or the body full screen moved the page behind (it holds still now, `styles/shell.css`); an update while in Mind kept the wrong place. Held by `tools/leave-check.cjs`. The keyboard on a real iPhone can't be tested here.
- [x] **Brief instead of play (Marcus, 26 Dec), v894, betas `brain` and `notes`.** `37-brief.js`, one icon in Mind named by the time of day; it goes through the real pages with your own things. Held by `tools/brief-check.cjs`. Only a real iPhone shows the sound and how smooth it is; whether Apple's song search answers from Cloudflare shows once it is live. Next, if he asks: the words written by the free AI at Cloudflare.
- [x] **Anatomy together with CNS, and the nerve outside the leg (Marcus, 26 Dec), v893.** In the whole body in the mind: Anatomy (`fleshSet` in 21-brain.js, `brain.flesh` in body3d.js) shows every muscle in its colour, CNS shines through. The way down to the foot is `ANKLE`, out to the shoulders `NECK`, in brain3d.js. Held by `tools/flesh-check.cjs`.
- [x] **The map easier to use (Marcus, 26 Dec), v892, beta `earth`.** Computer: words beside the globe; a trip and its sun together, on the phone one scroll apart (`.earthFoot`). `earthStep` and `earthReturn` are the way back, `earthPlaces` the list. Held by `tools/map-check.cjs`.
- [x] **Only notes that belong together are linked (Marcus, 27 Dec), v888, beta `brain`.** They were linked for the same category, project or person; now for what they are about (a helicopter in Projects and in To do), old notes too. Held by `tools/links-check.cjs`. Open: notes about the same thing in quite different words are not found.
- [x] **What is selected in Mind is clear (Marcus, 26 Dec), v887.** A line of light round the picked part, outside and inside (`makeRim` in `brain3d.js`), a ring round the note's dot, nothing said twice, play among the icons (`mindPlay` in 33-mind.js; Brief takes that place), and every icon at the right says what it does on the computer. Held by `tools/clear-check.cjs`.
- [x] **Every date on the one timeline (Marcus, 26 Dec), v884.** The sun's own year on the Earth and the clock's own strip by the body are gone: the one timeline stands in both, also under the body in the dark and on a friend's page. Friends without the betas keep the clock's strip. Held by `tools/timeline-check.cjs` (`clocks`).
- [x] **To do on one side of the brain, on every device (Marcus, many times, 27 Dec), v881.** A phone kept the first brain it saved (v757) for good, so the new map (v865) only reached devices that had none: old dots, new names. Now each model is kept under its fingerprint from files.json (`modelOf` in sw.js) and comes by itself with its version; the still picture and film of the old one go (`stillsFit`). Held by `updates`
- [x] **The hand works on every page on the computer (Marcus, 26 Dec), v880.** In Settings and everywhere else beside Home and Trends a click on the hand or the 3D view by your body did nothing: they were switched off in the same moment (`steerOff` in 14-render). Held by `tools/beside-check.cjs`.
- [x] **The brain easier on the computer (Marcus, 26 Dec), v877.** Two fingers look around inside, a pinch comes closer; every part says what it is called before you rest on it; a note inside the brain has the note it is tied to under it in orange (`insideGoes` in 29-inside.js), and its line is clear. Held by `tools/hover-check.cjs`.
- [x] **A tap on Exodia 2.0 no longer makes the box bigger (26 Dec), v871.** The card from 29 Nov is gone, with Exodia 1.0. What it said is written where the examples are typed (`modelSays` in 11-dock.js), the version and time light up beside the pill (first line in the box where the phone is too narrow), the pill still says Checking, Updating, Updated, and the change log still comes after an update. Held by `tools/update-check.cjs`.
- [x] **Past days you trained together (Marcus, 26 Dec), v867.** The friend's face on the closed day, their name on the open one, the timeline and the day on the Earth. From the plan (they said Going) or their log that day; `pastWith` in the worker, held by `tools/plan-check.cjs`. Not there: trainings together without a plan in Train together.
- [x] **One timeline (Marcus, 26 Dec), v858.** The calendar icon in the box opens a strip of days, the same in the log, Mind and on the Earth. Held by `tools/timeline-check.cjs`. Next, if he asks: more lifts than one at a time was drawn and is too messy.
- [x] **Version and time as you come in (Marcus, 26 Dec), v854.** Under the number beside Exodia 2.0, for 6 seconds at every opening and every return from another app: the time it shipped, or the day when that was not today. `verShow` in 12-shell.js, held by `tools/update-check.cjs`.

- [x] **The change log after tapping Exodia 2.0 (26 Dec), v864.** It was there from v204 to v514, went with the quiet updates of v515 (17 Nov); the pill of v603 showed four fixed things once and never again. Now the orange card shows the versions since you last looked (`logOpen` in 14-render), and `updates` fails without it.
- [x] A long pasted text becomes whole notes, seen before they are saved (Marcus, 26 Dec; v855, built as v845). Open: how well the real AI cuts, seen on `/api/note-check?split`.
- [x] **Out of Mind you are where you were, no note names over the page (Marcus, 26 Dec), v852.** Back, a link, the ×, Escape, from outside and inside the brain, phone and computer (`leave-check`).
- [x] **Brief button, checkboxes, dots (26 Dec), v834.** Morning brief right after the date, as "Get your own"; every checkbox and time in one column (`tick-check` holds it); no dot on a linked note from the part you are in.
- [x] **Trends beside Home on the computer (Marcus, 26 Dec; open since 8 Nov), v832.** Menu, Home, Trends side by side; a muscle or note opens on the right, × brings Trends back. He says later if he doesn't like it; the way back: revert that version's commits. Held by `tools/beside-check.cjs`.
- Pictures and files in a note, chosen with +, pasted or dropped, on all your devices; a locked note's stay on the phone (beta notes) (v787)
- A picture can come with a note put in for you (beta notes) (v788)
- [x] **Nothing goes live untested (Marcus, 23 Dec), done v785.** `sh tools/check.sh` taps every button on every page like a finger, times the common taps against v780, tries Safari's engine, and a version that hasn't passed is refused at the deploy. Found and fixed with it: the arrow on a day opened in Trends didn't close it, and a number marked to type over lost its mark when a note landed (100 became 1001025).
- To do always lands in To do (English and Swedish), a note that landed is read by the AI at Cloudflare afterwards, the mic is told the names in your notes (beta notes) (v780)
- [x] **A tap on a note's words only writes, and no name is respelled (23 Dec), done v779.** One editor in the notes, the brain, inside it, the calendar and the map; `offerIn` in 17b, `madeBeside` in 17e. Only slips that can be nothing else are fixed by themselves.
- [x] **Search in notes learns your words (22 Dec), done v767.** `foundFor` in 17b; kept on the note as `found`, so a locked note's words never leave the phone. No AI.
- [x] **What Exodia made is marked, and a tap changes it (22 Dec), done v765.** Dotted line under the exact words; `17e-made.js`, `/api/note-change` (one note, only when asked, never a locked one). Beta `notes`.
- [x] **Notes on all your devices, locked ones only on the phone (22 Dec), done v763.** `/api/notes`, table `notes` (made by the Worker itself; `migrations/0013_notes.sql` is the same and safe to run later), `17d-notesync.js`. Beta `notes`.
- [x] **Walk and Walking as two rows in Movement on Trends (21 Dec), done v735.** Trends groups activities by the parser's name (CARDIO_WORDS): Walking, walked, promenad count as Walk; same for Running, Cycling, Hiking, Swimming, Rowing.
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
