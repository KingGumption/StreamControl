# Game controls and Halloween release

## Quick Games in OBS

Open **Games**, choose **Prepare game**, and adjust its settings. Launching uses the values on screen for that run. Choose **Save as default** to reuse them for future launches, including chat and Stream Deck. Launching the quiz opens its timed joining lobby. Once someone joins, you can start the first question early. Stop the active game to clear its overlay before launching another.

For the same controls inside OBS, add a Custom Browser Dock pointing to `https://streamengagement.onrender.com/admin/games/quick` and sign in. A width of around 320 pixels works for the dock. The separate browser source that viewers see is `https://streamengagement.onrender.com/games`, at 1080 × 640.

The owner always retains control. Moderator dashboard accounts and verified platform moderators can operate games while **Allow moderator game controls** is enabled. It persists through restarts until switched off. Switching it off immediately blocks all moderator control commands in chat and the dashboard, including stop and next. Viewers can still join, answer and vote. Switching it off does not stop an active game. Existing timed permissions retain their old expiry until the owner first uses the new switch.

## Heist Night and Seasonal Rival

Open either game in Games and launch it on the shared OBS source. Twitch, YouTube and TikTok messages enter the same vote. Each platform account gets one ballot per voting stage.

**Heist Night** gives chat three stops to bank 500. Type 1 to take 100 or 2 for an even chance of 300 or zero. Each stop leaves earlier loot intact. Ties take 100. A silent round earns nothing.

**Seasonal Rival** hides a jewel beneath three cups. Watch the swaps, then type 1, 2 or 3 for the final position. The leading vote chooses the cup. A tie picks randomly between the leaders. The rival takes the round if chat misses or stays silent. Win two of three to claim the match.

Both games run automatically and hold the result until cleared. Use Close vote or Next round to speed up a round. Seasonal Rival uses the current theme and requires no external counter.

## Crowd Boss Battle

Choose **Campaign** to start or resume The Road to Midnight. You can still pick an individual boss or Surprise me. Save your preferred mode as default to use it on the next chat launch. Single battles leave your campaign intact.

To start over, stop the active game. As the owner, select **Start new campaign**, tick **Replace my saved campaign** and choose **Reset and start Chapter 1**. This clears rooms, items, blessings and campaign scores immediately. An earned crown stays unlocked. Reset is a one-time launch option and cannot be saved as a default.

### Before going live

Use Normal for a first run. Default voting windows are 15 seconds for rooms and upgrades, 18 for combat, 25 for danger or a ready ultimate, and 10 for Last Stand. Each has a two-second grace period. You can change these in the start options. Saved timers still apply. Resume keeps the current difficulty. A named opponent starts a separate duel without changing the save. Endless uses the campaign map; a named duel on that setting uses Normal.

| Difficulty | Rules |
| --- | --- |
| Story | Two starting potions, lighter hits, no mutations, 35 HP recovery. |
| Normal | One potion, 20 HP recovery and a chapter checkpoint. |
| Nightmare | Harder hits, tougher bosses, 10 HP recovery and a full restart on defeat. |
| Endless | Each cleared gate raises enemy health and damage. The top five runs on this installation are ranked by gates cleared, then MVP points. |

* Chat chooses **1** or **2** for the two random rooms, **3** for the boss. The host can override a room vote. Clearing both rooms opens the gate. A map or upgrade vote waits for participation. Combat continues even on an empty vote.
* Side rooms take a battle or one shared puzzle vote. Type 1, 2 or 3. The Blacksmith needs two strikes that reach the exact heat, the Witch needs both ingredient rules followed and the Campfire needs the missing rune in a repeating group of four. A wrong answer spends the room without charging HP. With no ballots the same puzzle stays open. Finishing both rooms opens the boss gate.
* The Belfry gives a potion, the Vault grants a 24 HP ward, the Blacksmith adds 7 damage for the chapter, the Campfire heals up to 32 HP and converts unused healing to ward and the Witch exchanges 15 HP for 12 attack this chapter. The Witch requires at least 16 HP. Beat the Ash Knight for an automatic revive or the Reflection for double damage on your next strike.
* **1 Attack**, **2 Defend**, **3 Heal**. Defending blocks 60% and primes a 1.5× strike. A perfect block on a telegraphed heavy attack reflects damage and stuns. Chain good tactical choices for critical strikes. Each participating turn fills the crowd meter. At 100%, the next boss vote offers **1 Unleash** for 42 bonus damage. Choose **2** or **3** to save it. Side battles can fill the meter without spending it.
* Five portrait awards recognise boss finishes, blocks, healing, charging the meter and overall participation. The score uses instrumental music and creature sounds with no spoken dialogue.
* The Pumpkin King and Regent retreat behind a 24 HP imp. The King's imp adds 4 damage each turn it survives after summoning. It absorbs the entire hit, including excess damage. Type **1** to clear it. The ultimate stays ready while the imp shields the boss. The Wyrm freezes a party that stops attacking. Defend its breath, then attack at two ice stacks to thaw for 8 extra damage. Break the Golem’s shell with a power hit to gain 8 ward before its response, then strike again. Change tactics when the Regent predicts a repeated move to gain 12 extra ultimate charge. An empty potion slot cannot earn that bonus.
* Thorns punishes unpowered attacks. Ravenous restores a third of damage dealt. Frenzy adds five damage in later phases. The Graveyard sigil automatically revives at 55 HP. Once per run, Last Stand gives chat seven seconds plus network grace to rally with any number. Half the largest combat turnout, rounded up and capped at 12, revives the hero at 50 HP.
* Choose Ember for +4 damage, Iron for 3 less incoming damage, or Bloom for +10 to heals and recovery. Each stacks five times. Taking a capped blessing restores up to 20 HP.
* Every accepted ballot earns one contribution point when the vote settles. Backing the chosen combat action earns another. The final victory unlocks the crown for future campaigns.
* Stop to leave the overlay. Progress is saved after each settled vote. Resume starts the pending turn with a fresh clock. The streamer can let the game run automatically.

### Midnight music and cutscenes

The first vote includes an extra 4.2 seconds for the opening scene. Room arrivals and blessing transitions play between votes. When the second side room opens the gate automatically, the reward and guardian introduction share a 7.4 second reveal. The next combat turn gets its full voting time.

Correct puzzle voters earn two extra points. The overlay highlights one supporter of the winning play and counts the others. Sword gems show active rewards and permanent blessings. Chapter attack upgrades expire when the gate falls.

Boss Battle plays original local music layered with wind, fire and clock sounds. The map, side rooms, four guardians and both endings have separate cues. In OBS overlay setup, set Overlay volume for the master level and Boss music level for the score. For example, `/games?volume=30&music=45` plays music at 45% of the master level. Use `music=0` for effects only or `muted=1` for silence. Use a single audible Games source to avoid doubling the soundtrack.

## Chat commands

Broadcasters always have access; moderators require the switch. Viewer chat cannot launch or stop games. Roles come from the connected platform event, not names typed in chat.

- `!launch quiz`: open joining and automatically start after 30 seconds (configurable 5–300 in game controls).
- `!start quiz`: start an open lobby early after at least one player joins.
- `!launch hill`, `!launch snacks`, `!launch escape`, `!launch higher`, `!launch split`, `!launch boss`, `!launch number`.
- `!stop`: stop the current game (or use `!stop gamename`).
- `!next gamename`: advance/reveal the active game.
- `!games`: list game IDs and usage.

Only one game can occupy the overlay at a time, including its final results. Stop it through chat or the controls before launching any game again. Repeated launches cannot reset it. The manual quiz page remains available. Empty automatic quiz lobbies close without starting; the dock shows the reason. Existing quiz passes, grace period and speed rewards are unchanged.

## New games

Word Vault, Higher or Lower, Split the Crowd and Secret Number Hunt have separate **Launch full board** and **Launch gameplay corner** buttons. Both use the round settings on screen. To position the corner independently in OBS, use `/games/full` (1080 x 640) and `/games/corner` (480 x 220) in the same scene. Each source shows only its corresponding launch. The original `/games` source combines both layouts for single-source scenes. **Save as default** saves the game settings without taking it on air. Start Word Vault with `!launch word`. Viewers nominate or back a word by sending five letters on their own, such as `CRANE`.

All games, including Quiz and King of the Hill, use one transparent-when-idle OBS browser source: `https://streamengagement.onrender.com/games`. Set Width 1080 and Height 640. Replace the separate game sources with this one; the active game appears automatically. The round-based arcade games use 3–10 rounds, with five by default or seven for Secret Number Hunt. Arcade turns allow 10–60 seconds and start at 20 seconds by default. Crowd Boss Battle continues until either side loses all health. First valid vote per platform account per round locks; vote totals stay hidden until reveal. Results remain visible until Stop.

| ID | Rules |
|---|---|
| snacks | British snacks and sweets versus world snacks and sweets. Vote 1 or 2. Each unique matchup displays country of origin. A round win adds one team point; ties and empty rounds score neither side. Highest team score wins the match; equal scores draw. |
| escape | Vote 1 or 2. The majority picks the route, with a random pick on a tie. Safe choices earn a key. Collect keys in half the configured rounds, rounded up, to escape. Empty rounds earn nothing. |
| higher | A playing card is shown. Ace is low and king is high. Vote 1 for higher or 2 for lower. The next card cannot be equal. Each correct player earns one point. |
| split | Choose 1 or 2. The smaller non-empty group earns one point each. Equal groups or everyone picking one side gives no points. Scores decide the leaderboard. |
| boss | Type attack, defend or heal. The highest vote selects the team action. Defeat the boss before the team runs out of health. |
| number | One guess from 1–100 per player per round. After a miss, keep the half containing the target and remove numbers ruled out by guesses. Empty rounds leave the range unchanged. All exact guesses in the winning round share the win. |

Snack origins describe product origins, not current factory locations or company ownership. The initial bank has 12 British entries and 10 international entries, enough for a maximum-length match without repeating either side. Sources are recorded for each entry in `src/snack-bank.json`, using manufacturer histories including [Tunnock’s](https://www.tunnock.co.uk/about-us/), [Swizzels](https://swizzels.com/about/our-history/), [Pocky](https://www.pocky.com/about/), [Haribo](https://www.haribo.com/en/about-us/history) and [Calbee](https://www.calbee.co.jp/en/corporate/history/product.php).

Hill now includes 57 topics, each with ten options. Launch presets can restrict topics to Halloween, gaming, food, screen, debates or general. Recently offered topics are avoided where the selected pool permits. New topics use locally generated title-and-icon cards; the original topics retain their existing cached artwork.

## URL colour variants

Append `?theme=halloween`, `?theme=ghost` or `?theme=slime` to `/games`, `/polaroid` or `/overlay`. The shared games source forwards the colour variant to each game. If the URL already has parameters, use `&theme=...`. For Games, omit the theme parameter to follow the overall theme in Graphics. Applying Classic, Spooktober, Vice City or Christmas updates the active game immediately. A game URL with a supported theme specified keeps its fixed palette. The dock has themed overlay links. Themes alter presentation colours, not photo pixels or gameplay; correctness and platform identity colours remain distinguishable.

## Stream Deck

1. In the owner’s Quick Games dock, expand **Stream Deck setup**, then create a device key. Only its hash is stored on the server. A replacement revokes the old key. The key controls games only; it cannot access photos, account settings or tests.
2. Create `%USERPROFILE%\.streamcontrol-device.json` with this JSON, pasting the key locally:

   ```json
   {"baseUrl":"https://streamengagement.onrender.com","token":"PASTE_DEVICE_KEY_HERE"}
   ```

3. In Stream Deck, use a System → Open action pointing to a launcher in `scripts/streamdeck`, such as `launch-snacks.cmd` or `launch-quiz.cmd`. They call the installed Node helper; no extra Stream Deck plugin is required. Keep the local JSON private. For an alternative location, set `STREAMCONTROL_DEVICE_CONFIG` to its absolute path.

The helper also supports `node scripts/game-control.cjs launch snacks` and `stop snacks`. Direct integrations can POST JSON `{"action":"launch","game":"snacks"}` to `/api/games/action` with `Authorization: Bearer YOUR_KEY`. Never put keys in URLs. Browser GET requests cannot launch a game.

## Polaroid capture

Normal redeems require OBS streaming output to be active and not reconnecting. Recording or virtual camera alone is insufficient. Unknown status blocks capture. Checks occur before accepting the request, after any queue delay, and at the local connector immediately before taking the screenshot. Queued jobs are invalidated when OBS disconnects or the stream ends. They are not saved for the next broadcast.

Only the authenticated owner’s test route can bypass live status. Sending `isTest`, changing a username, or using a moderator account cannot bypass it. Both cloud and PC connector need this release. Test photos remain marked as tests in the existing capture pipeline.


## Arcade presentation and audio

The shared `/games` source still uses a 1080 x 640 canvas. Arcade games now have illustrated stages, animated choices, countdown cues and result reveals. Boss Battle uses the selected opponent or draws one at random. The pig and the boss react to the actual turn result. A full-health heal saves the potion.

Snack Wars serves real product photographs from local WebP files, with origin labels. Sources and credits are recorded in `public/snack-art/manifest.json`. Open Food Facts contributor photos retain their CC BY-SA 3.0 attribution; manufacturer images and packaging belong to their respective owners. Images were resized/compressed, not generated. The game scenes use vector artwork and CSS scenery; the boss and adventurer art uses generated, stylised ink-and-cel-shaded sprites. Arcade audio is synthesised locally.

In Quick Games, select the overlay theme and audio volume, then copy the Games overlay link into the OBS browser source. Volume defaults to 30%. Use `/games?volume=20` for 20% or `/games?muted=1` for silence; these options also work alongside `theme=halloween`. The settings travel with the copied URL. They do not change an OBS source until its URL is updated. The Hill admin preview is muted to avoid duplicate audio.

Effects run only on game phase changes, not each vote. Reconnect snapshots do not replay past sound cues. Reduced-motion preferences disable decorative motion, and stopping or replacing a boss round cancels pending attacks. Browsers may require an interaction before allowing audio; OBS browser sources use their normal audio routing.
