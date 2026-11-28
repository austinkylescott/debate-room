# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Any small friend group, found publicly, who want to stage their own Jubilee-style discussion episodes. The groups don't know the maker, so the app has to explain itself: a stranger opening an invite link or scanning a QR code must understand where they are and what to do next without help.

Each Room has people in distinct roles (terms from `GLOSSARY.md`):

- **Host:** creates the Room, builds the Lineup, chooses Prompts and runs Rounds. May also take part.
- **Co-Host:** given the controls for running Rounds; Room-level controls stay with the Host.
- **Participant:** takes part in Rounds under a nickname chosen on joining. No account.
- **Spectator:** watches the Stage and may react, never takes part.

The usual scene today: the group is on a voice call they already use (typically Discord), and everyone has the Room open on a phone held at arm's length in a dim room, or on a laptop beside the call.

## Product Purpose

Debate Room gives a friend group the structure of a discussion show: Rounds in set Formats (Spectrum, Middle Ground, Surrounded) over Prompts people take positions on, with hidden lock-ins, reveals, the Floor, timers, votes, Moods and a Recap.

A great night has all four of these, none traded for another:

1. **The conversation flows.** The app stays out of the way; people talk, not tap.
2. **People take real positions.** Hidden lock-ins and reveals draw out honest disagreement.
3. **It feels like an episode.** The Host can run a show-like night with a Lineup and a Recap.
4. **It's easy to start.** Someone opens a Room and has everyone in from an invite link or QR code in about a minute.

## Positioning

Not a party game or a poll app. Debate Room exists to facilitate and provoke real discussion among friends, using Jubilee-style Formats and server-enforced hidden positions (a Playing person can never see others' positions before a reveal).

Today it is a staging layer: the conversation happens on the group's own call, and the app holds only the Stage, the Floor, positions, votes and timers (ADR 0001). The stated direction is for Debate Room to become _the_ platform for these discussions, with a voice interface and related features added later. Built-in voice or a transcript must plug into the existing Floor concept rather than replace it (ADR 0001; issues #2, #4).

## Operating Context

- A Room moves through **Planning** (Host builds the Lineup; others see only the Preview, with Surprise Prompts hidden), **Live** and **Ended**. Between Rounds people gather in the **Waiting Room**.
- The **Stage** is the shared live view everyone sees; it is read in glances during a minutes-long spoken conversation.
- Joining is by invite link or QR code with a nickname. There are no accounts in v1.
- Rooms expire after 7 days of inactivity; the Recap is kept until then. The Recap logs events only, never what was said.
- Content comes from **Featured Packs** grouped by **Topic** and tagged **Chill** or **Spicy**, plus Prompts the Host writes.

## Capabilities and Constraints

- Vue 3 + TypeScript app built with Vite+; interactive controls are built on UI SDK (`@ui-sdk/vue`, ADR 0003).
- Backend is one Cloudflare Durable Object per Room, which enforces every Format rule (hidden positions, removal votes, chair races, caps, Host PIN rate limiting); clients send intents and render state (ADR 0002). The same Worker serves the app: one deploy, one origin, tied to Cloudflare.
- No cross-Room database in v1, so accounts, saved Packs and duplicated Lineups need a new store later (issues #1, #3).
- **Hidden information is a product rule, not a styling detail.** Before a reveal, someone Playing must not be able to infer others' positions from the DOM, accessible names, ordering, counts, or animation timing.
- Terminology is fixed by `GLOSSARY.md`. Copy uses Room, Round, Prompt, Stage, Floor, Lineup, Waiting Room, and never lobby, game, player, moderator or user.
- Not built yet, and open: built-in voice/video (#4), spoken transcript (#2), host accounts and saved Packs (#3), early sign-up from the Preview (#5), duplicating a Lineup (#1).

## Brand Commitments

- Name: **Debate Room**.
- Voice: speaks like a good host. Short and warm, and it tells people what they can do next ("11 of 11 locked in · you can move now").
- Disagreeing is part of the fun, not an alarm.
- Spicy Prompts (politics, religion, identity) are treated seriously, never mocked.
- The established Atomic visual world is binding and recorded in `DESIGN.md`; the designer's original package is archived in `docs/design/`.

## Evidence on Hand

- Featured Pack content: `src/content/featured-packs.ts`.
- Designer's archived package, previews and references: `docs/design/`; redesign notes per issue: `docs/redesign/`.
- Demo capture tooling: `demo/`.
- No testimonials, user counts, press, pricing or public launch claims exist. Don't invent them.

## Product Principles

1. **Talk over tap.** Every screen should cost the conversation as little attention as possible. If an interaction pulls eyes off the group for long, it's wrong.
2. **Honesty needs secrecy.** Hidden positions are what make real disagreement safe; never leak them, in any channel.
3. **Run it like a show.** The Host is producing an episode, so structure, pacing and the Recap should make the night feel staged and memorable.
4. **Strangers in a minute.** A new group with no guide must get from invite to first Round fast; every first-run state explains itself.
5. **Grow into the platform.** Today's staging layer is the foundation for built-in voice later, so concepts like the Floor must hold up when the app hears the conversation.

## Accessibility & Inclusion

- WCAG AA: text at 4.5:1 and meaningful graphics at 3:1, in both the dark and light themes.
- Touch targets at least 44px; a visible focus ring on every control.
- Every animation has a reduced-motion alternative.
- Glance test: at arm's length, in a dark room at 50% brightness, people can tell within 3 seconds what the Prompt is, who has the Floor and where they stand.
- Information never depends on colour alone (Agree and Disagree differ strongly in lightness for colour-blind viewers).
- Usable at phone width (390px) held beside a call, and on a laptop at half width beside Discord.
