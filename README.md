# Hatty's Universe 🌌

Welcome to **Hatty's Universe**, a fun, interactive 3D digital universe created to showcase all the exciting projects, platforms, and tools I use and am passionate about. 

## Hatty Network flight and living worlds

Pick **Start a short flight** to tour seven Hatty project worlds, starting at Learn With Hatty. **Land & hunt** pauses the route. Follow the compass on the surface and press E or tap **Scan beacon** in range to read the site's briefing. Opening the website is optional. Your Hatty Network beacon progress stays in this browser.

Each landable world also has three off-route **Hidden signals**. Look for low violet lights or open the optional receiver to get a direction, then walk or drive close and select **Decode signal**. These brief reads do not affect credits or replace any website beacon. Decoded notes can be reread and stay in the current browser.

After landing, open **Explore farther** in the field panel to track one of three habitats. Walk or drive to the golden marker and survey it to unlock a field note. The original landing sites, caves, samples, and beacons are still available. Habitat notes are separate from the game economy.

For Port Aurora's arrivals concourse, open **Flight deck → Nexus** and choose **Nexus · Social station**. The Star Relay and existing station activities are still available.

## Playing on separate devices

Public comlink provides public chat and presence when a broker is reachable. Same-browser fleet tabs use a local room; sending someone that room's six-character code will not connect their device. For an internet fleet, run the included relay with Node.js 22.12+ or Bun and the `ws` package on a host with a publicly reachable, persistent **wss://** address. A static site upload alone does not start the relay.

Each pilot opens **Settings → Pilot & Comms Relay**, enters that same address, and selects **Connect to relay**. Wait until it says **Connected to shared relay**, then create a fleet and share its six-character code. A link like `https://hattyuniverse.org/?relay=wss%3A%2F%2Frelay.example` can prefill a known relay. A hosted relay needs its own access controls if access should be restricted; the fleet code is not server authentication. A relay outage does not send that session’s chat to a public comlink. Different public failover brokers can serve separate groups; use a shared relay to avoid that for friends.

## Beyond the Horizon (Phase 5.2)

In Flight Deck → Nexus, land on a world. Walk with WASD and drag to look around. After touchdown, select Drive rover or press R. W/S provide forward and reverse, A/D steer, and releasing the throttle brakes. The touch pad works in both modes. The rover parks automatically at caves and base management.

Select a cave in the field targets. Approach the ring and press E or tap the action. Study the central relic to unlock the Amber and Jade passages. Select either passage, move forward through the junction and read the seal for 35 CR on first discovery. Recording both on a single world unlocks Echo hunter. Use Leave cave to return outside.

In Cantus, Mirra or Kora, approach the gold storefront on the right, or choose Shop. Walk to the counter and select Trade. Merchants use your existing Market cargo, credits and equipment.

Use Photo in Nexus to capture the current view. Journal holds discoveries and up to 12 captioned JPEGs, with downloads and confirmed removal. Photos are saved separately from flight progress in this browser. Download favorites before clearing site data or switching devices.

## A Universe That Breathes (Phase 5.1)

Open Flight Deck → Nexus → Orbital station → Mirra. Use Wait to move through daylight, local weather, sunset, night and dawn. Land on Cardano to follow the same sky from the valley. Visit The AI Hub for dust storms and Privacy Gadgets for snow. The natural cycle lasts 100 seconds, with a different offset for each world. Wait changes only your current session.

Watch from the end of the plaza as shuttles arrive every 25 seconds. Residents meet ships, seek shelter and return after sunrise. Reduced motion disables lightning and parks the shuttle. Synthesized environmental audio follows the effects mute and volume controls.

## The Living Universe (Phase 5.0)

From Flight deck → Nexus, choose Orbital station. Walk toward the diamond with W or the touch controls, then press E or tap Talk. The left exhibit behind Nova is the star atlas and the right exhibit is your travel log.

Visit Cantus (The AI Hub), Mirra (Cardano) and Kora (VOI). Talk to the local guide, hear a passenger's request and take them aboard. Select the highlighted city and talk to its guide to choose an ending and earn 75 CR. Complete all three for Star ferryman. You can leave and resume from Nexus. The standalone preview stores progress locally and runs solo.

The Zenith relay changes hosts every six hours on a shared UTC schedule. Talk to Nova for 25 CR once per shift. In the connected site, bring two pilots within 4.5 m of Nova to see the starburst together. Multiplayer requires the same relay and distinct pilots.

## Galactic civilizations (Phase 4.9)

Build a habitat in Nexus, then open Flight deck → Colonies. Meet a local envoy and choose how to respond. New requests arrive three minutes after each decision and wait for you. At 20 trust you can add two housing wings for 60 CR each, welcoming four residents per wing.

With two bases, select a destination and send one unit of the origin world's first resource. Settle the shipment after 30 seconds for 45, 60 or 80 CR based on standing at departure. Both colonies gain trust. Progress and credits stay in this browser. Visit codes share a snapshot of the buildings, including housing, without sharing the owner's council or cargo.

## Planetary bases (Phase 4.8)

In **Flight deck → Nexus**, land on a planet or moon, select a sample, follow the white ring and collect it. Choose **Build base** and select a cargo sample to spend. Each structure consumes one unit of any surface sample. Relic shards and credits stay in your inventory. Each of the 56 destinations has one fixed building site.

- Build a habitat first. Choose a name, roof and lighting, then **Save design**.
- The harvester produces one unit of the world's first resource per minute, up to six. Time away counts. Select **Move to cargo** to collect it for trade or construction.
- The greenhouse and observatory add settlers. Finish all four buildings on one world for Frontier architect.
- Revisit a settlement from the Nexus base list. Use **Copy visit code** to share a read-only snapshot. Friends can paste the code into Nexus and walk around without a relay. Codes contain the name, world and appearance. Changes require a new code.

Base ownership, inventory and production are local to the browser profile. Production uses the device clock and is calculated when you return.

## Expanded landings and the Galactic Exchange (Phase 4.7)

All 56 planets and moons have a playable landing site. The Sun remains in orbit view. Search the Guide and choose **Land & learn**, use the galaxy map, or pick a destination in Nexus. Approach the ring and press E or tap Scan. The Guide tracks first completions. The three original research sites still hold the Keeper words and their samples and caves still count toward the original badges.

Open **Flight deck → Market** or visit the Port Aurora concourse to trade. A first correct lesson earns 50 CR and daily freight earns 90 CR. Each world has three sample deposits worth 30, 45 and 65 CR per unit. Harvest them again after local midnight. Each newly studied cave relic also yields one saleable shard worth 120 CR. Selling a shard keeps your original discovery. Existing field collections receive matching cargo on their first upgrade.

Use Outfitters to purchase the Aurora or Atlas, wing and engine finishes, a 7 m survey lens or a double-yield extractor. Upgrades install automatically. Select Equip for purchased designs. Cargo, credits and purchases live in the browser's expedition save. This is a local game economy without real-money transactions or player-to-player transfers.

## Living planets (Phase 4.6)

Land through **Flight deck → Nexus**. A local day lasts 100 seconds of surface play. The Wait button advances to the next weather or light change. Spot turns the view toward the herd leader. Movement and weather are simulated locally, and reduced motion slows the animals and particles and removes lightning.

| Landing site | Wildlife | Weather | Cave | Discovery |
| --- | --- | --- | --- | --- |
| Cardano | Suncrest | Rain squall | Ember Hollow | Sunstone heart |
| The AI Hub | Prismback | Dust storm | Resonant Deep | Singing geode |
| Privacy Gadgets | Mistwalker | Snowfall | Frost Grotto | Frost pearl |

Select the cave in the field guide. Walk past the central ruins to the marked entrance. Press E or tap the prompt to enter, then approach the relic and study it. Follow the blue exit ring or use Leave cave. The caves are private chambers. Discover all three relics to earn Deep explorer in Missions. Your browser saves your discoveries.

## Planetary exploration (Phase 4.5)

Open **Flight deck → Nexus** and select **Land** for Cardano, The AI Hub or Privacy Gadgets. These same worlds have a landing option on the galaxy map. Your current Hangar design appears in the automatic descent and stays on the local landing pad. Skip landing bypasses the sequence, as does the browser's reduced motion preference.

Use WASD to walk, drag to look around and turn with the arrow keys. On touchscreens, use the movement pad and drag the view. Select a sample in the field guide and follow the white ring. Press E or tap **Collect sample** when in range. Each site has three samples. All nine earn Field naturalist in Missions. Progress is stored locally.

Choose **Ancient ruins** to track the research beacon again. Scan it to continue the original three-word mystery. **Return to orbit** takes you back to the selected planet in space. Each location is a bounded exploration area.

## Living civilizations (Phase 4.4)

Open **Flight deck → Nexus** and stay on the social station. The Port Aurora concourse works solo, including in the standalone preview. Scroll down past the concourse to reach Channel 07 and the Wayfarer rescue.

- **First contact** begins with the abandoned Kestrel. Fly to it, then tap the prompt or press R. Echo the recorder's tones and follow the song to the Vey. Your choice of home determines where you can visit them later. The choice is saved in this browser.
- **Freight** rotates among three merchant crews at local midnight. Load supplies, intercept the convoy and tap the transfer prompt or press R. Rejoin from Freight if you miss the convoy. Finish a delivery on three different days to earn Trade winds.

The concourse residents and convoys are simulated locally. Story progress and delivery counts use the existing expedition save. These activities do not require a relay.

## Starfall Expedition (Phase 4.3)

Press **L** in free flight or choose **Flight deck → Fleet**. Create a fleet and share the six-character code with up to five other pilots. Each pilot chooses **Warp to formation** to arrive in a separate slot facing the beacon. Steering remains manual. The captain selects the next destination.

Two pilots must scan within 72 ly of the same beacon and stay there together. The second scan starts a six-second countdown for the fleet. Saffron Reach produces a supernova, Mirage Drift an ion veil and Glass Passage a meteor stream. A pilot arriving later can still scan with a partner for credit. Earn **Starfall** by participating at all three locations. The badge stays in this browser. Room progress lasts until the fleet closes.

- For a quick test, open the standalone preview twice in the same browser profile with tab sharing enabled. Keep the captain's tab open. Closing it ends the local fleet.
- For multiplayer, run the updated relay with Bun or Node 24 and ws. Keep `js/fleet-room.js` alongside `server.js` in its original directory structure. All pilots must use the same relay. If the captain leaves, the next connected member takes command. The public presence channel does not carry fleet codes.
- While in a fleet, the automatic solo schedule pauses. Shared events follow the fleet clock even when the Flight deck is open. Changing course ends the current shared event. The captain can replay a completed survey's event.

## Galactic Radio and sky events

Press **G** in free flight or open **Flight deck → Radio**. Aurora News carries fictional station bulletins. Orbit FM uses the site's soundtrack and music controls. Deep Signal follows the current pilot's Wayfarer rescue. A local English voice enables optional narration. Sound effects mute also silences radio announcements. Music has its own play and pause control.

The first automatic warning arrives after 32 seconds of free flight. After a six-second countdown, watch for the supernova. An ion veil, meteor stream and solar tide follow in rotation, with 90 seconds of free flight between events. The schedule pauses in the Flight deck and during tours, battle and warp. Each pilot has a local schedule. Reduced motion disables automatic launches.

To preview an event, choose it on the Radio tab. Manual Solar tide moves you to the Hatty Sun. Open the Radio tab and select End event to stop an active sequence. The last eight messages stay in the log for the current session. Station, speech, automatic event and bulletin preferences are stored in the browser.

## Port Aurora and Safe passage

Press M and choose Port Aurora on the galaxy map. Approach the station and tap the docking prompt or press R when in range. In the Nexus, follow the Channel 07 signal. Send Wayfarer a route, return to the port and dock again. Missions records the Safe passage badge. The Guide can answer questions about Wayfarer.

Ambient traffic and rescue progress are local to the pilot. A private relay is optional for meeting other pilots in the Nexus. Performance mode runs fewer traffic routes and limits distant city lights and satellites.

## Orbit Sprint and flight guide

The updated intro plays once per browser profile unless reduced motion is enabled. Use Flight deck → Hangar → Replay intro at any time. Drag to rotate a custom ship in the Hangar.

Open Flight deck → Race to fly Orbit Sprint. Steer with WASD, arrows or a drag. Boost with Space or the on-screen button. The pace ship finishes in 20 seconds. Your total includes a three-second penalty per missed gate. Personal bests save on this device.

A server running the updated server.js offers shared top ten times. Pilots must choose to submit a callsign and time. One best time is kept per case-insensitive callsign. The server writes orbit-times.json in its working directory. Set ORBIT_SCORES to a path on writable persistent storage for a hosted relay. Results are client reported and names are unverified. Use this feature for casual competition only. Static hosting alone supports local results.

The Guide answers common questions and plots routes using local data. It offers optional on-device AI only when a compatible model is already available. The Bitcoin button contacts mempool.space on demand to display block height and the 30-minute fee estimate. No API key is needed.

## First flight and the Nexus

Press **M** for the Flight deck, **V** to cycle clear, chase and cockpit views, and **P** in free flight to compose a PNG. Skip the opening movie with Escape or Space. The Guide searches the built-in catalog and can read results aloud when the browser supports speech.

In **Nexus**, choose Cardano, AI Hub or Privacy. Walk to the ring using WASD, turn with the arrow keys or drag, and press **E** to scan. Touch controls are on screen. Collect all three words and scan the social station ring to decode the transmission. Visit the observatory to arrange lighting and see your discoveries. Prism Run is an on-foot time trial. Follow the indicator to each of six gates.

Two connected pilots standing at the social station ring activate Star Relay together. Times are personal bests shared with pilots currently in the same zone. The observatory is private. Progress is browser-local and separate between the standalone preview, localhost and the deployed site.

## What is this?
Instead of a boring, traditional list of links, I wanted to build a world that you can actually explore. Every "planet" in this universe represents a different project, tool, or community. You can fly around the cosmos in 3D, take a guided tour, and discover new and exciting things just by interacting with the celestial bodies around you.

## Why did I create it?
I made this to be an engaging and visually stunning way to share my journey in the digital space. Whether it's learning resources, crypto platforms like Cardano and Voi, privacy gadgets, or content creation tools, this universe holds all of my current interests.

**The universe is constantly expanding!** As time goes on, new planets will be added to the cosmos, and we will see just how big we can make Hatty's Universe. 

## How to Explore
- **Desktop**: Use WASD to fly and Shift to boost. Move the mouse to look around. Escape or right-click releases the cursor. Click-and-drag mode is available in Settings.
- **Mobile**: Use 1 finger to look around and 2 fingers to fly, or use the on-screen controls. 
- Open Worlds to browse, inspect, warp, or launch a lab. Pick Unexplored to see what remains in your passport. With the cursor free, click a planet to inspect it before visiting its website.
- Select a sector before starting Take a Tour to explore just that region. Choose All Sectors for a galaxy-wide tour.

## Local Setup
If you want to run this locally:
1. Open the folder in your terminal.
2. Run a simple local server (e.g., `python -m http.server 8000` or `npx serve`).
3. Visit `http://localhost:8000` in your browser.

## Flight deck

Press **M** during free flight or click **Flight deck**. Opening it ends battle mode. Choose a destination on the map or in the searchable list. Drag to pan and scroll or use the buttons to zoom. Choose Lyra Gate or Orion Gate to reach a hidden world. Umbra is a black hole with a slingshot route. Bonus worlds stay separate from the original passport.

In the hangar, select an airframe, wing color and engine glow. Enable **Show ship in flight** for the exterior view. Daily missions reset at local midnight. Ship settings and achievements are stored in this browser.

For local Windows testing, double-click Start-Hatty-Preview.cmd in the outer project folder. It starts the site on port 8123 and the local relay on 8124 with the installed Bun runtime. Keep its window open while testing. Open the same address in another tab to test a second pilot. Close the launcher to stop that preview. For a server-free alternative, open Hatty-Preview.html directly in Edge or Chrome. The standalone copy is solo only. Regenerate it after changes with Bun and Build-Hatty-Preview.mjs in the outer folder.

## Verification

Run `node --test tests/*.test.mjs` with Node 22.12 or later. See AUDIT.md for the latest browser checks and remaining live tests.

---

*Created by HattyHats*
