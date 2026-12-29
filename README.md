# PLATFORM 0: THE LAST ANNOUNCEMENT

A first-person 3D psychological horror mystery inspired by **Motihari Junction, Bihar**. The station layout, incidents, characters and supernatural story are fictional; this is not a simulation of real incidents at the actual railway station.

## Story structure
The full story is designed as one continuous escape journey divided into **eight clue chapters**. Each chapter is completed by solving its central clue, not by replaying the same scripted scare. Encounters are intended to vary by location and player exploration. After the eighth clue, the finale becomes a train-top escape sequence.

1. The Last Train — recover the station's first missing record.
2. The Silent Waiting Room — identify which passenger never boarded.
3. The Signal That Shouldn't Exist — decode the dead signal.
4. The Coach Without a Number — find the hidden carriage record.
5. Beneath the Footbridge — trace the sound below the station.
6. The Timetable Loop — break the repeating 12:07 schedule.
7. The Platform Zero Manifest — discover who the final passenger is.
8. The Last Announcement — solve the final clue and escape on the moving train.

## Run locally
- Install Node.js 20 or newer.
- Run `npm install`
- Run `npm run dev`
- Open the local URL shown by Vite.

## Controls
- Desktop: WASD move, mouse look (click the game), Shift sprint, C crouch, E interact, F flashlight, I inventory, J notebook, Esc pause.
- Touch: left pad moves; swipe the right side to look; on-screen buttons interact, sprint, crouch, flashlight, inventory and notebook.

## Development status
Chapter 1 contains the fuse, locker and station-office investigation. Chapter 2 now has a waiting-room investigation with three distinct passenger traces (ticket, luggage tag and photograph) and a board deduction. Chapters 4–8 now have separate clue records and a final escape interaction. The five-bed life system and respawn flow are implemented. Six distinct apparition encounters now occupy separate station zones: trackside, ticket counter, waiting bench, footbridge, parcel yard and concourse hall. Their movement profiles vary (direct pursuit, faster rush, lateral drift and sudden forward appearance). Browser and device playtesting remains necessary; these are prototype AI behaviours, not a finished adaptive enemy system.

## Tech
Three.js, JavaScript ES modules, Vite, Web Audio API and localStorage checkpoint saves.


## Mobile and presentation update
- Landscape-first mobile play with an on-screen rotate reminder when the device is portrait.
- Main menu includes New Game, Continue, Settings and Normal / Medium / Hard horror modes.
- Settings include graphics quality, look sensitivity, character dialogue subtitles and mobile haptics.
- Character subtitle dialogue and brief camera fear reactions accompany distinct encounters.
- Difficulty changes encounter proximity, scare response and flashlight drain.
- Graphics quality adjusts render resolution and enables soft shadows on High.


## Visual quality and mobile sensitivity
- High graphics is the default profile for the sharpest available rendering, texture filtering and full device pixel ratio (capped for stability).
- Medium balances rendering resolution and texture filtering.
- Low reduces render resolution and texture filtering for smoother performance on weaker devices.
- Mobile look sensitivity is adjustable from 1 to 30 and is applied directly to swipe camera movement. The selected value is saved locally.


## Investigation progression and final escape

Clues 4–8 now have separate two-part investigation checks before the main record can be examined:

- **Clue 4 — Coach Without a Number:** inspect the S-0 carriage seal and compare its register.
- **Clue 5 — Beneath the Footbridge:** locate the maintenance hatch and turn its locking wheel.
- **Clue 6 — The 12:07 Loop:** trace the clock relay and verify the timetable board.
- **Clue 7 — Platform Zero Manifest:** inspect the manifest stamp and listen at the platform speaker.
- **Clue 8 — The Last Announcement:** restore reel power and tune the announcement frequency.

After the final reel is recovered, the departure control starts a moving train sequence. Abhi is placed on the train roof while the train travels out of the yard; the ending completes after the ride. Checkpoint state records the investigation steps and the escape sequence.

The train and investigation props are procedural prototype geometry. They are functional gameplay scaffolding, not a finished cinematic asset pass.
