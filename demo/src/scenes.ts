// What each feature scene says. `target` names a box the capture recorded for that screen
// (public/shots/shots.json), so each numbered callout rings the real element.
export interface Callout {
  target: string;
  title: string;
  body: string;
}

export interface FeatureSceneData {
  shot: string;
  kicker: string;
  title: string;
  callouts: Callout[];
  dark?: boolean;
  frames: number;
}

export const FEATURES: FeatureSceneData[] = [
  {
    shot: "planning",
    kicker: "Plan the night",
    title: "Build a Lineup of Rounds",
    frames: 220,
    callouts: [
      { target: "format", title: "Three Formats", body: "Mix Spectrum, Middle Ground and Surrounded, Round by Round." },
      { target: "packs", title: "Ready-made Packs", body: "Pull Prompts from Packs by topic, Chill or Spicy, or write your own." },
      { target: "pack", title: "Pick what suits the Round", body: "Each Prompt says which Formats it works for." },
    ],
  },
  {
    shot: "invite",
    kicker: "Bring people in",
    title: "Invite with a link or QR code",
    frames: 170,
    callouts: [
      { target: "live", title: "Go Live when you're ready", body: "The Room opens to friends only when the Host says so." },
      { target: "qr", title: "Scan or tap to join", body: "Share the link in a group chat, or put the QR code on screen." },
    ],
  },
  {
    shot: "join",
    kicker: "No sign-up",
    title: "Join with just a nickname",
    frames: 160,
    callouts: [
      { target: "nickname", title: "A nickname is all it takes", body: "No accounts and no downloads: it runs in the browser." },
      { target: "join", title: "Play or watch", body: "Join as a Participant, or as a Spectator who watches the Stage." },
    ],
  },
  {
    shot: "spectrum-hidden",
    kicker: "Format · Spectrum",
    title: "Take a stand, privately",
    frames: 200,
    callouts: [
      { target: "slider", title: "Slide to where you stand", body: "From Strongly Disagree to Strongly Agree." },
      { target: "lock", title: "Lock in", body: "Nobody sees your position until the reveal." },
      { target: "count", title: "No peeking", body: "Everyone sees only how many have locked in." },
    ],
  },
  {
    shot: "spectrum-revealed",
    kicker: "Format · Spectrum",
    title: "The reveal",
    frames: 220,
    callouts: [
      { target: "prompt", title: "One Prompt at a time", body: "The Prompt takes centre stage while the room weighs in." },
      { target: "orbit", title: "See the whole room", body: "Everyone at a notch orbits it, with their Mood and raised hand." },
      { target: "yours", title: "Your orbit is open", body: "See who stands with you, and move if you change your mind." },
    ],
  },
  {
    shot: "floor",
    kicker: "Take turns",
    title: "The Floor keeps it fair",
    frames: 200,
    callouts: [
      { target: "timer", title: "A speaking timer", body: "The speaker's time drains around them." },
      { target: "speaker", title: "Who's on, who's next", body: "Raised hands queue up in order." },
      { target: "raise", title: "Raise your hand", body: "One tap to ask for the Floor." },
      { target: "moods", title: "React any time", body: "Seven Moods show how the room feels, live." },
    ],
  },
  {
    shot: "check-in",
    kicker: "Read the room",
    title: "How did that land?",
    frames: 160,
    callouts: [
      { target: "card", title: "A Mood Check-in", body: "After each Prompt, everyone answers in 15 seconds." },
      { target: "keep", title: "Keep it or change it", body: "Confirm your Mood with one tap." },
    ],
  },
  {
    shot: "middle-ground",
    kicker: "Format · Middle Ground",
    title: "Pick a Side, then meet in the middle",
    frames: 200,
    callouts: [
      { target: "sides", title: "Two Sides", body: "Everyone joins one Side for the whole Round." },
      { target: "bowl", title: "Step into the middle", body: "Show you see the other Side's point. It stays hidden until the reveal." },
      { target: "lists", title: "The Host keeps it balanced", body: "Move people between Sides when you need to." },
    ],
  },
  {
    shot: "surrounded",
    kicker: "Format · Surrounded",
    title: "One voice against the room",
    frames: 200,
    callouts: [
      { target: "atom", title: "The Center holds the Prompt", body: "Challengers wait on the outer shell for their turn in the chair." },
      { target: "timer", title: "Timed Exchanges", body: "Each Challenger gets the chair for a set time." },
      { target: "seats", title: "The room decides", body: "Challengers can vote someone out of the chair." },
    ],
  },
  {
    shot: "host-menu",
    kicker: "Host tools",
    title: "Run the night your way",
    frames: 150,
    callouts: [
      { target: "menu", title: "Manage people", body: "Make a Co-Host, rename or remove someone. Menus become sheets on phones." },
    ],
  },
  {
    shot: "recap",
    kicker: "After the show",
    title: "Relive the night",
    frames: 160,
    callouts: [
      { target: "moods", title: "A Recap of every Prompt", body: "Where people stood, who moved, and how it felt." },
      { target: "download", title: "Keep it", body: "The Recap stays for 7 days, or download it." },
    ],
  },
  {
    shot: "dark",
    kicker: "Made for everyone",
    title: "Light, dark, and accessible",
    dark: true,
    frames: 150,
    callouts: [
      { target: "theme", title: "Light or dark", body: "Or follow the device. Large touch targets, screen-reader names and reduced motion throughout." },
    ],
  },
];

export const USE_CASES = [
  { title: "Friends' game night", body: "Settle the pineapple-on-pizza debate, once and for all." },
  { title: "Classrooms and clubs", body: "Get every student to take a position, not just the loudest." },
  { title: "Team offsites", body: "Surface where the team really stands, then talk it through." },
  { title: "Streams and podcasts", body: "Let the audience Spectate while guests debate live." },
];
