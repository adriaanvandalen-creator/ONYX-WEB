import type { CrownStyle, StaffTier } from "@prisma/client";

export const OWNERS = [
  { name: "Frikkie Botha", roleTitle: "Owner & Developer", bio: "Builds the scripts, breaks the scripts, fixes the scripts before you log in." },
  { name: "Minkie Botha", roleTitle: "Owner", bio: "Keeps the community running and the doors open." },
  { name: "Calvin Botha", roleTitle: "Owner", bio: "Looks after the streets, the cars and everything with an engine." },
  { name: "Ruan Botha", roleTitle: "Owner", bio: "Makes sure every story in the city gets a fair shot." },
].map((o, i) => ({ ...o, tier: "OWNER" as StaffTier, sortOrder: i }));

const SHARED = [["Exclusive Discord Role", "shield"], ["Priority Queue", "zap"], ["Supporter Badge In City", "badge"], ["Early Access To Events", "calendar"]];
const ELITE = [["Walk-In MLO Access", "home"], ["Priority Car Request Processing", "car"]];
const ROYAL = [["Gold Crown Tag", "crown"], ["Monthly Owner Q&A Access", "message"]];

export const PACKAGES: { slug: string; imageUrl: string; name: string; subtitle: string; carsPerMonth: number; walkInMlo: boolean; priceCents: number; featured: boolean; crownStyle: CrownStyle; entitlementText: string; badgeText: string | null; description: string; perks: string[][] }[] = [
  { slug: "vip", imageUrl: "/photos/garage.webp", name: "VIP", subtitle: "Exclusive Supporter", carsPerMonth: 1, walkInMlo: false, priceCents: 25000, featured: false, crownStyle: "SILVER", entitlementText: "Request 1 Car a Month", badgeText: null, description: "Back the city and get one car of your choice added every month.", perks: SHARED },
  { slug: "vip-car", imageUrl: "/photos/bmw-bronze.webp", name: "VIP CAR", subtitle: "Drive In Style", carsPerMonth: 2, walkInMlo: false, priceCents: 29000, featured: false, crownStyle: "SILVER", entitlementText: "Request 2 Cars a Month", badgeText: null, description: "For the petrolheads. Two car requests every month.", perks: SHARED },
  { slug: "vvip", imageUrl: "/photos/lounge.webp", name: "VVIP", subtitle: "The Elite", carsPerMonth: 1, walkInMlo: true, priceCents: 33000, featured: false, crownStyle: "PLATINUM", entitlementText: "Request 1 Car a Month and get a Walk-In MLO", badgeText: null, description: "A walk-in interior of your own, plus a car request every month.", perks: [...SHARED, ...ELITE] },
  { slug: "vvip-plus", imageUrl: "/photos/amg-front.webp", name: "VVIP+", subtitle: "The Royal Experience", carsPerMonth: 2, walkInMlo: true, priceCents: 50000, featured: true, crownStyle: "GOLD", entitlementText: "Request 2 Cars a Month and get a Walk-In MLO", badgeText: "Full royalty", description: "Everything we offer. Two cars a month, your own walk-in MLO and a seat at the owners' Q&A.", perks: [...SHARED, ...ELITE, ...ROYAL] },
];

export const FEATURES = [
  ["Custom MLOs", "building", "bar", "Walk into shops, clubs, precincts and homes with no loading screen. Every interior is built for roleplay, with somewhere to stand, sit and talk."],
  ["Police & EMS", "siren", "police-night", "Structured departments with ranks, training and real case work. Pull shifts, run scenes and keep the city breathing."],
  ["Gangs & Turf", "swords", "alley", "Claim blocks, run operations and hold what you take. Every move needs a story behind it, and the other side has one too."],
  ["Legal Jobs", "truck", "truck-highway", "Trucking, towing, mining, deliveries and more. Honest work that pays, with crews worth joining."],
  ["Businesses & Housing", "home", "house-terrace", "Buy a house, stock it and furnish it. Open a shop, hire staff and set your own prices."],
  ["Custom Car Packs", "car", "skyline-r34", "From a tired bakkie to something that wakes the whole street. New cars land every month, many of them picked by players."],
  ["Player Economy", "coins", "shop-parys", "Prices move because players move them. What you mine, cook, build and sell sets what things cost."],
  ["Events & Braai Nights", "flame", "braai", "Car meets, races, live shows and a lekker braai night when the week is done. Bring your own tongs."],
].map(([title, icon, img, body], sortOrder) => ({ title, icon, body, imageUrl: `/photos/${img}.webp`, sortOrder }));

export const RULES: { title: string; intro: string; rules: [string, string][] }[] = [
  { title: "Before you play", intro: "Community standards for fair, immersive, and high-quality roleplay.", rules: [
    ["18+ Server", "ONYX RP is an 18+ server. You must be 18 or older to apply for the whitelist and to play in the city."],
    ["Roleplay First", "Story beats ego.\n• Respect: no toxicity or baiting.\n• Evidence: keep recordings for tickets.\n• Staff discretion: severe cases may skip warnings."],
    ["Common Sense Applies", "These rules are written to protect story-driven RP, reduce loopholes, and give staff clear standards to enforce. Common sense always applies. Looking for technical loopholes or “what the rules do not say” arguments may still result in punishment."],
  ] },
  { title: "General roleplay", intro: "", rules: [
    ["RDM (Random Deathmatch)", "Killing, downing, or seriously injuring another player without a valid in-character reason, reasonable escalation, or meaningful interaction is RDM. Violent roleplay must have context.\nExamples: running up and shooting a stranger with no buildup; joining someone else’s beef and opening fire without being part of the RP"],
    ["VDM (Vehicle Deathmatch)", "Using a vehicle as a weapon to hit, ram, disable, or kill players without valid roleplay is VDM. Unrealistic or repeated ramming is also punishable, even if it does not cause a kill."],
    ["Combat Logging", "Leaving the server, intentionally crashing, or disconnecting to avoid injury, arrest, robbery, debt, or any roleplay consequence is prohibited. If a crash genuinely happens, make a clear effort to return and continue the scene where possible."],
    ["New Life Rule (NLR)", "If your character fully dies, you forget the direct events that led to your death. You may not return to the same hostile scene, use information from that death, or continue the same fight after revive."],
    ["Breaking Character / FailRP", "Remain in character during active roleplay. Do not stop scenes to argue rules, call out “scuff,” or complain about outcomes. Finish the scene first and then open a ticket if needed.\n• Low-effort, meme, or immersion-breaking roleplay may be treated as FailRP.\n• Using OOC excuses to refuse obvious roleplay is also FailRP."],
    ["Metagaming", "Your character may only act on information they personally learned in roleplay. Anything learned from streams, Discord, out-of-city chat, another character, or while dead is not valid IC knowledge.\n• No stream sniping or watching a POV to locate people.\n• No relaying scene information through external calls.\n• No passing information between your own characters."],
    ["Fear for Life / Value of Life", "You must treat dangerous situations like your character’s life matters. If you are at gunpoint, heavily outnumbered, or seriously threatened, roleplay accordingly instead of acting fearless for a win.\nExamples: refusing simple demands while surrounded; jumping cliffs in a supercar to escape cuffs; running into an active shootout with no reason"],
    ["Winning Mentality", "Do not sacrifice roleplay quality just to “win.” Rule-lawyering, baiting technicalities, refusing believable losses, or abusing mechanics for outcomes will be punished. Onyx RP values the story over the scoreboard."],
    ["Toxicity / Harassment / Drama", "Personal attacks, bullying, discrimination, sexual harassment, hate speech, threats, or targeted OOC drama are not tolerated in-game or around server-related spaces."],
    ["Powergaming", "Powergaming is forcing unrealistic actions, forcing outcomes onto others, or using mechanics in a way that bypasses fair roleplay.\nExamples: using a game function to identify someone your character should not know; forcing another player to comply with no chance to react"],
    ["Exploit / Mechanic Abuse", "Using bugs, animation abuse, emote abuse, ragdoll abuse, desync, or known broken interactions for an advantage is prohibited. Report exploits to staff instead of using them."],
    ["Voice / Sound Abuse", "Mic spam, earrape, disruptive soundboards, and intentionally irritating voice behavior are not allowed. Keep voice comms understandable, immersive and realistic."],
    ["Character Realism", "Characters must fit a serious roleplay environment. Joke names, vulgar names, troll personas, or unbelievable character concepts may be denied, renamed, or punished."],
  ] },
  { title: "Scenes", intro: "", rules: [
    ["Initiation / Escalation", "Violent roleplay must have believable buildup unless the scenario naturally supports immediate violence. Players should have a fair chance to understand the threat, conflict, or demand before the scene turns lethal."],
    ["Returning to Scenes", "If you are downed, killed, or removed from a hostile scene, you may not rejoin it to continue fighting or assisting. This includes coming back after hospital revive, reconnect, or swapping vehicles and clothes."],
    ["Third-Partying", "Only people already naturally involved in the roleplay may join a scene. Calling extra backup, outside muscle, or “boys from Discord” after a scene goes bad is not allowed."],
    ["Moving Bodies on Scene", "Do not move downed players just to delay EMS, stretch scenes, or deny roleplay. Bodies may only be moved when needed for access, safety, or believable scene progression. G muscle may not be pressed whilst the scene is still active. EMS will charge a penalty at their discretion."],
    ["Downed Player Rule", "Once you are fully downed in a live scene, you are out of that fight. You cannot be picked up mid-gunfight and return to shooting, tackling, or chasing."],
    ["Scene Clear", "A scene is considered clear when the active threat is over and the winning side has allowed medical roleplay or processing to start. Once a scene is clear, no one may reopen it or turn it back into a fight."],
  ] },
  { title: "Law enforcement and EMS", intro: "", rules: [
    ["On-Duty EMS / PD Protection", "On-duty law enforcement and EMS may not be robbed for gear or used as easy hostages to start crimes. Ambient roleplay involving them must be natural and may not cripple emergency services.\nPolice and EMS may be taken hostage for ambient scenes only when 5 or more are actively on duty."],
    ["Emergency Vehicle Theft", "Stealing or breaking into active law enforcement or EMS vehicles is prohibited unless a specific approved event or staff situation says otherwise."],
    ["Police Use of Force", "Police should respond with realistic force. Deadly force should match the threat presented. If a suspect is unarmed or not presenting lethal force, non-lethal options should be reasonably considered where appropriate."],
    ["Traffic Stops & Road RP", "If law enforcement sees you commit a traffic or road crime, they may stop you. Do not refuse the stop or break character by arguing “desync,” “spider,” or game mechanics inside the scene."],
    ["Post-Chase Heat", "After escaping a major police scene, your vehicle and outfit may remain suspicious for a reasonable period. Changing clothes and hiding vehicles after crime is expected roleplay."],
    ["AI Medics", "AI medics may only be used once the scene is fully safe and no EMS are available. They may never be used to skip active roleplay or avoid waiting for a proper scene clear."],
  ] },
  { title: "Vehicles and driving", intro: "", rules: [
    ["Realistic Driving", "Drive in a believable way for the road, traffic, weather, and vehicle type. Highway speed may be higher than city speed, but reckless driving with no regard for life is still punishable."],
    ["Off-Road Driving", "Only vehicles reasonably made for off-road use may take part in serious off-road driving. Off-road tires alone do not turn a road car into an off-road vehicle. Dirt roads and tracks are not treated as full off-road."],
    ["Unrealistic Escapes", "You may not launch vehicles off mountains, hit impossible jumps, or use clearly unrealistic stunts just to escape roleplay. Vehicle behavior must remain believable."],
    ["Unroadworthy Vehicles", "If a vehicle is clearly unsafe or heavily damaged, roleplay that condition and make use of towing or mechanics where appropriate instead of driving as if nothing happened."],
    ["Specialty Vehicles", "Dragsters and similar niche vehicles are for approved events, controlled areas, and proper uses only. Using them normally on public roads may result in removal or punishment."],
  ] },
  { title: "Crime, heists and hostages", intro: "", rules: [
    ["Heist Limits", "Official heists are capped at 6 criminals and 7 responding PD unless staff announces otherwise. Do not hide extra shooters off-scene or rotate people in and out to bypass the cap."],
    ["Heist Wait Time", "Criminals must give police a fair opportunity to respond before leaving a heist. Do not instantly farm and disappear. If no police arrive after the expected wait, you may leave.\nThe minimum waiting time is 15 minutes."],
    ["Heist Cooldowns", "Groups may not chain-farm heists or repeatedly hit the same content in one restart. Cooldowns begin when you lose police, get caught, or leave a scene with no police response."],
    ["Hostage Rules", "Hostages must be naturally obtained and roleplayed properly. No fake hostages, no repeated chain use of the same hostage, and no using obviously cooperating friends just to force police leverage."],
    ["Robbery Rules", "Robbery must make sense in roleplay and remain reasonable. You may not over-rob, force bank transfers, force permanent ownership transfers, take MLO keys, or take protected assets such as VIP coins.\n• Do not target obviously new players unfairly.\n• Do not use robbery as an excuse for random griefing."],
    ["Ambient Criminal Activity", "Anything not listed as an official heist is ambient criminal RP. Ambient scenes still require believable roleplay, escalation, and fairness. “Ambient” never means “no rules.”"],
    ["Cop Baiting / EMS Baiting", "Repeatedly provoking police or EMS with no real roleplay purpose just to force chases, scenes, or shootouts is prohibited."],
  ] },
  { title: "Civilian criminal groups", intro: "", rules: [
    ["Heist Participation", "Civilian criminal groups may take part in general criminal roleplay and approved heist content. They are still bound by all scene and escalation rules."],
    ["Gang Shootout Involvement", "Civilian criminal groups may not assist official gangs in gang wars, gang retaliation, or official gang-vs-gang conflict scenes."],
    ["Ambient Shootout Limit", "If a civilian criminal group starts an ambient shootout with another group or gang, they are limited to 6 people on that scene."],
    ["Beef Resolution", "Once a shootout has concluded, the issue is considered over unless new, meaningful roleplay occurs. Repeating the same conflict over and over with no fresh story is poor RP.\nThink outside of the box."],
  ] },
  { title: "Official gangs", intro: "", rules: [
    ["Official Members Only", "Only official members listed on the gang roster may participate in official gang wars or official gang conflict scenes. Associates are not official fighters."],
    ["Gang Identification", "During gang activity, members should reasonably represent their gang through clothing, vehicles, and presence so rivals and police can identify who they are dealing with."],
    ["Gang RP Philosophy", "Gang conflict must be rooted in real story: disrespect, territory, debt, theft, retaliation, politics, or business. Random shootouts with colors on are not acceptable gang RP."],
    ["Initiation & Retaliation", "Gang conflict must begin through believable escalation. Once one gang initiates, they cannot endlessly force repeated hits with no new RP. Retaliation should be clear, meaningful, and identifiable rather than anonymous sniping."],
    ["Gang Alliances", "Alliances may be used for trade, setup, and information. They may not be used to combine shooters in conflict against rival gangs or police."],
    ["Police Involvement", "Police do not need OOC warning that a gang conflict is happening. If they arrive, they will respond in character and gangs must deal with the outcome."],
  ] },
  { title: "Recording, reports and evidence", intro: "", rules: [
    ["Recording Requirement", "PD, gangs, and players heavily involved in criminal scenes are expected to keep recording software running while in the city. Full-session or long-form capture is strongly encouraged."],
    ["Clip Quality", "Evidence must show context. Tiny out-of-context clips, muted clips, or clips with no buildup may be rejected."],
    ["Footage Retention", "Keep footage for at least 48 hours. If you cannot provide POV when asked, staff may decide based on the evidence that is available."],
    ["Complaints & Tickets", "Complaints must include clear video evidence with audio. Staff are not required to investigate hearsay-only complaints. If you also broke rules in the same scene, you may receive punishment too."],
  ] },
  { title: "Fair play", intro: "", rules: [
    ["Diving Gear", "Diving gear may not be used during shootouts or abused for unfair transitions from water to combat."],
    ["Doors, Lifts & Loading Points", "Camping doors, lifts, ladders, stairs, or transition points where players cannot fairly react is considered powergaming."],
    ["Emote Abuse", "Using emotes during shootouts or chases for advantage is prohibited, including fake-death behavior or animation cancels."],
    ["Helmets", "Helmets are banned during shootouts unless a specific server rule or event states otherwise."],
    ["Restricted Storage Tricks", "Do not store weapons or gear in any slot or system area the server specifically flags as exploit-heavy or restricted."],
    ["Broken / Restricted Fight Locations", "If staff marks a location as bugged, glitched, or banned for combat, it is off limits for shootouts until reopened."],
  ] },
  { title: "Businesses and jobs", intro: "", rules: [
    ["Business Ownership", "Whitelisted business owners may not control multiple major whitelisted businesses unless staff explicitly approves it."],
    ["Business / Gang Conflict", "Business owners should not hold roles that create obvious conflict with whitelisted gangs or sensitive positions unless staff approves it."],
    ["Business Responsibility", "Whitelisted businesses are expected to stay active, staffed, and relevant to city roleplay. Long-term neglect may result in ownership review or removal.\nBusinesses should at least be open every day from 6pm to 10pm."],
    ["Mechanic Availability", "Mechanic businesses should make a reasonable effort to have staff available during major city hours, especially when their services affect the wider RP economy."],
    ["Repair Kits", "Only mechanics may use repair kits if that is how the city economy is balanced. Selling restricted repair tools without approval is not allowed."],
    ["Uniform Worker Protection", "Players actively working in uniform at approved business premises should not be unfairly targeted in ways that destroy normal business RP. Staff may treat these areas as limited protection zones depending on context."],
  ] },
  { title: "Communication, ads and system use", intro: "", rules: [
    ["Ad System Abuse", "Ads are for roleplay communication, not admin requests, OOC chat, trolling, or locating friends."],
    ["Meta via Ads", "Using the ad system to pass hidden information, track friends, or bypass normal communication limits is metagaming."],
    ["Protected Items & Assets", "You may not rob or force-transfer protected system items or permanent assets, including MLO keys, VIP coins, ownership items, business rights, or other staff-designated protected property."],
  ] },
  { title: "Server mechanics and restarts", intro: "", rules: [
    ["Tsunami Hold", "All crime must stop 30 minutes before and 30 minutes after a server restart. Do not start scenes that cannot reasonably finish before a tsunami window."],
    ["Restart Times", "Server restarts follow South Africa time and should be respected as city-wide cooldown periods. Joining during an unstable restart window for advantage is punishable."],
    ["Restart Window Conduct", "Do not fly in early during an unstable restart period to gain priority, stash loot, avoid consequences, or start scenes before the city is stable."],
  ] },
  { title: "Safe zones", intro: "", rules: [
    ["Protected Areas", "EMS premises, staff-declared safe zones, and clearly protected service/business areas are treated as safe or limited-protection areas depending on context."],
    ["Safe Zone Restrictions", "No robbing, kidnapping, attacking, baiting, or starting hostile scenes in safe zones. You may not hide in a safe zone to avoid an active scene, and you may not border-camp safe zones to abuse protection."],
    ["Worker Safety", "Business workers in uniform, especially at active service locations, may receive extra protection when they are genuinely performing job roleplay."],
  ] },
  { title: "Characters and accounts", intro: "", rules: [
    ["Character Creation", "Use a believable freemode character and choose a name that fits serious roleplay. Offensive, troll, celebrity, or obviously fake names may be denied or force-changed."],
    ["No Ped Models", "Use freemode characters unless staff has explicitly approved something different for a special purpose."],
    ["Starting Fresh", "Deleting a character to start over means losing that character’s identity, assets, and progress. Staff are not required to restore anything you chose to wipe."],
    ["Alt Accounts / Ban Evasion", "Using alternate accounts to dodge punishment, bypass cooldowns, bypass restrictions, or gain any unfair advantage is prohibited and may result in permanent removal."],
  ] },
  { title: "ERP and nudity", intro: "", rules: [
    ["Private Only", "ERP and nudity are allowed, but never in public. Keep it private."],
  ] },
  { title: "Administration and enforcement", intro: "Onyx RP is built on fairness, realism, respect, and story-driven scenes. Use common sense, do not hunt loopholes, and when in doubt ask staff first.", rules: [
    ["Staff Discretion", "Staff have final say on interpretation, context, and punishment outcomes. Not every rule break will receive the same punishment; severity, intent, and history all matter."],
    ["Ticket Conduct", "Use support tickets respectfully. Do not harass staff, argue rulings in public, or bring OOC grudges into the city because you dislike an outcome."],
    ["Consequences", "Rule breaks may result in warnings, kicks, timeouts, character punishments, asset removal, temporary bans, or permanent bans. Severe violations may skip all warning stages."],
  ] },
];

export const FAQS: Record<"packages" | "join", [string, string][]> = {
  packages: [
    ["How does billing work?", "You pay once when you subscribe and then on the same day every month, in Rand, through our payment gateway. We never see or store your card number. An invoice lands in your inbox after each payment."],
    ["How do I cancel?", "Open My Account, go to Billing and choose Cancel subscription. You are not charged again and you keep every perk until the end of the month you paid for."],
    ["How do I claim my car?", "Go to My Account, then Car Requests, and send us the model with a link or a picture. Staff check that it suits the server, then install it. You can follow each step there."],
    ["How is my walk-in MLO granted?", "It is switched on with your VVIP or VVIP+ subscription. Once your FiveM account is linked under Connections, the city knows it is you. Staff will contact you on Discord to settle the location."],
    ["How long do perks take to start?", "Usually within a minute of your payment. Your Discord role can take a little longer if Discord is busy. Reconnect to the city to pick up in-game perks."],
    ["What happens if I change tier?", "Your new tier starts straight away with a fresh monthly payment, and the old subscription stops. Days left on the old tier are not refunded, so the best time to switch is near your renewal date."],
  ],
  join: [
    ["FiveM will not launch", "Right-click FiveM and run it as administrator. If it still fails, close it, open %localappdata%\\FiveM\\FiveM.app and delete the folders inside data called cache and server-cache. Leave game-storage alone. Then start FiveM again."],
    ["I am stuck on the loading screen", "The first join downloads all our custom content, so give it 10 to 15 minutes on a normal line. If nothing moves after that, restart FiveM and turn off any VPN."],
    ["Textures are missing or buildings look melted", "Lower Texture Quality and Extended Texture Budget in the graphics settings, then restart. Closing your browser frees up graphics memory too."],
    ["My ping is high", "Use a network cable instead of Wi-Fi, pause downloads and check that nobody is streaming on the same line. If it stays high, open a ticket with a screenshot of your connection info."],
    ["I was kicked for modified files", "The server only accepts a clean game. Verify your GTA V files in Steam, Epic or the Rockstar launcher, and remove anything you added to the FiveM mods and plugins folders."],
  ],
};

export const NEWS_CATEGORIES = [["Announcements", "announcements"], ["Updates", "updates"], ["Events", "events"]];
export const NEWS = [
  { title: "Royalty Packages are live", slug: "royalty-packages-are-live", category: "announcements", coverUrl: "/photos/amg-wheel.webp", pinned: true, daysAgo: 2, tags: ["packages", "store"], excerpt: "Four tiers, from one car request a month to two cars and your own walk-in MLO. Here is what each one gets you.", contentHtml: "<p>You asked how you can support the city. Now you can, and you get something back for it.</p><h2>Four tiers</h2><p><strong>VIP</strong> gives you one car request a month. <strong>VIP CAR</strong> doubles that. <strong>VVIP</strong> adds a walk-in MLO, and <strong>VVIP+</strong> is the full royal treatment with two cars, the MLO and a seat at the monthly owners' Q&amp;A.</p><h2>Where the money goes</h2><p>Hosting, custom interiors and car models. That is it. Nothing you buy gives you an advantage in a fight, and it never will.</p><p>Sign in with Discord, pick a tier and your perks start within a minute.</p>" },
  { title: "New on the roads this month", slug: "new-on-the-roads-this-month", category: "updates", coverUrl: "/photos/car-meet.webp", pinned: false, daysAgo: 6, tags: ["cars", "update"], excerpt: "A fresh batch of player-requested cars, better handling and a lighter download.", contentHtml: "<p>The workshop has been busy. This month's batch came almost entirely from your car requests.</p><h2>What changed</h2><ul><li>New player-requested cars at the dealership</li><li>Handling reworked on older models, so they no longer drive like a shopping trolley</li><li>Smaller textures across the pack for a faster first join</li></ul><p>Found a car that misbehaves? Open a ticket with the model name and we will have a look under the bonnet.</p>" },
  { title: "Braai night: how it works", slug: "braai-night-how-it-works", category: "events", coverUrl: "/photos/braai-grid.webp", pinned: false, daysAgo: 11, tags: ["events", "community"], excerpt: "Guns away, tongs out. Everything you need to know before you come through.", contentHtml: "<p>Once the week is done, the whole city is welcome around the fire. Cops next to robbers, bosses next to bus drivers.</p><h2>House rules</h2><ul><li>The venue is a safe zone. No weapons, no robberies, no arrests.</li><li>Park neatly. The car meet happens right outside.</li><li>What you hear at the braai can be used in character, so choose your words.</li></ul><p>Dates are announced on Discord. Supporters get early access, so they can grab a spot close to the fire.</p>" },
];

/** Real photographs to set the mood until the first in-game screenshots are uploaded. Each one credits its photographer. */
export const GALLERY = [
  ["Johannesburg, golden hour", "City Life", "johannesburg-gold", "Simon Hurry"], ["Skyline under the highway", "Cars", "skyline-r34", "Andrew Mascote"], ["Evening by the pool", "Houses", "house-firepit", "Cesar Cid"], ["Lion's Head, Cape Town", "City Life", "lions-head", "Marlin Clark"],
  ["Parked under the canopy", "Cars", "car-row", "Rana Singh"], ["Behind the bar", "Interiors", "bar", "Andreas Andreas Conrad"], ["Camps Bay after sunset", "City Life", "camps-bay", "Benjamin le Roux"], ["Terrace and pool", "Houses", "house-terrace", "Cesar Cid"],
  ["Back alley", "City Life", "alley", "Albert Stoynov"], ["Grey AMG", "Cars", "amg-front", "Rana Singh"], ["Downtown Johannesburg", "City Life", "johannesburg-street", "Ingo Stiller"], ["Lounge", "Interiors", "lounge", "Woody Kelly"],
  ["Villa at dusk", "Houses", "villa-pool", "Salman Saqib"], ["Level two, after hours", "Cars", "orange-garage", "Erik Mclean"], ["Mustang in the rain", "Cars", "mustang-rain", "AngelsSloppyPhotos"], ["Green light", "Cars", "green-supercar", "Alex Wicks"],
  ["Durban at dusk", "City Life", "durban-dusk", "Marlin Clark"], ["Late stop at the garage", "Cars", "forecourt", "Patrick Schiele"], ["Kitchen with a bar", "Interiors", "kitchen", "Kam Idris"], ["Lights on", "Houses", "house-white", "Arthur BAUDRY"],
].map(([title, category, file, credit], i) => ({ title, category, imageUrl: `/photos/${file}.webp`, sortOrder: i, status: "APPROVED" as const, credit: `${credit} on Unsplash` }));

/** Sample figures so the stats band is not empty on day one. The dashboard flags them until they are replaced. */
