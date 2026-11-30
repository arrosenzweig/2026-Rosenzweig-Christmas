# 🎄 Rosenzweig Christmas 2026

A family gift-list site: everyone keeps their own wish list, peeks at everyone
else's, and quietly claims the gifts they're buying so nobody doubles up.

This is the first working draft. The structure and behaviour are all here; the
per-person styling is deliberately plain for now.

## Running it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build into dist/
```

## How it works

**Pick a profile.** Ten tiles over a Christmas night scene --- red, green and
gold, falling snow, swinging gold bells, mistletoe in the corners, Santa and a
team of eight reindeer crossing the sky with a trail of stars, and elves
hammering away at their workbenches along the bottom. It is all CSS and SVG, so
there is nothing to download, it stays sharp at any size, and it holds still for
anyone browsing with "reduce motion" on. Choosing a tile sets who you are for
the rest of the session.

**My Profile.** Upload a profile picture --- dragging, zooming, turning and
straightening it in a round cropper before it is saved, and you can reopen that
cropper any time with **Adjust**. Pick the emoji that stands for you everywhere
your picture doesn't fit. And write your *general* gift notes ---
sizes, colors, allergies, what not to buy. Notes can be written notes, photos or
links, and they're about how to shop for you, not about any one gift. Everyone
sees them when they open your list.

**My List.** Add a gift with a title, a link, a photo — any one of them is
enough. Whatever you leave blank gets filled in (see *The elf* below). Each item
shows its photo, its title, its note, and a priority of three stockings: grey by
default, 1 / 2 / 3 lit for Low / Medium / High.

Once a gift is on your list, **click any part of its card to change it** — the
photo, the title, the note, the link, the priority. Hovering shows you what can
be edited; Enter or clicking away saves, Escape puts it back. The small **×** in
the corner removes the item. Sort by A→Z, newest added, or highest priority.

**Christmas Wishes.** Pick one person — one at a time — and you get their page.
It opens with their profile picture, their name beneath it and how many items
they have below that, with their gift notes laid out alongside. Then, if you've
claimed anything for them, a **Gifts you're giving** section; that section simply
isn't there when you haven't claimed anything. Then the rest of their list with
the three sorts. It's read-only, and you never see your own list here. For each
item you can mark:

- **Pending purchase** — covered with a red candy-cane watermark for everyone
  else. Holds expire after **5 days**; after that the item goes back on the
  board for anyone to buy.
- **Bought** — blurred for everyone else, with a big wrapped-gift clipart over
  it so nobody can tell what it was. You still see it normally.

An item can sit in pending and move to bought later.

**Gifts several people can buy.** Some things --- socks, candles, slime --- are
fine to get more than one of. On your own list each gift has a checkbox:
*Only one person should buy this* / *Several people can buy this*. Tick it and
that gift stops locking: nobody's claim blurs it or candy-canes it for anyone
else, everyone keeps their own **Pending purchase** and **Bought** buttons, and
the card quietly says how many others are already buying it. Everybody's claim
is tracked separately, so each person sees only their own in Santa's Workshop,
with their own five-day countdown.

Ordinary gifts are untouched by this: one claim, locked for everyone else,
exactly as before.

**Santa's Workshop.** Your own shopping board: everything you have on hold and
everything you've bought, kept apart. Pending gifts show how much time is left
before the hold lapses, and turn red in the last day.

## The elf (auto-fill agent)

`src/lib/searchAgent.js` fills in whatever an item is missing, in three stages,
stopping as soon as the item is complete:

1. **Your own search endpoint.** Set `VITE_ENRICH_API` to an HTTPS endpoint that
   accepts `POST {title, link, image}` and answers `{title, link, image}`. This
   is the only stage that can search the web from a description, because that
   needs an API key and a key cannot live in a browser.
2. **Link lookup** (no key, works today). Paste a link and the page's own real
   title and product photo are fetched through Microlink's free public API.
3. **Offline filler.** A shopping-search link built from the title, and a
   wrapped-present card with the title written on it.

Whatever stage answers, names come out Title Cased and trailing asides are split
into a short note underneath: "Kendra Scott earrings --- opal please" becomes
**Kendra Scott Earrings** with *Opal* as its subtitle.

### Refresh AI photo

Every gift on your own list has a **Refresh AI photo** button. Pressing it
searches for another picture of whatever the gift is called and swaps it in.
Press again for a different one --- each press walks further down the results.

**Point it at Google Images.** Out of the box it can only search Creative
Commons libraries (Openverse, Wikimedia), which hold somebody's old snapshot of
"thermal shirt" rather than the product anyone asked for. That is why the
pictures are weak. Google's own image index is one API away and answers browser
requests from this site; it needs two free values:

1. **An API key** --- [console.cloud.google.com](https://console.cloud.google.com)
   -> APIs & Services -> Library -> **Custom Search API** -> Enable ->
   Credentials -> Create credentials -> API key.
2. **A search engine id** ---
   [programmablesearchengine.google.com](https://programmablesearchengine.google.com)
   -> Add -> tick **Search the entire web** -> create -> copy the **Search
   engine ID**, then in its settings switch **Image search** ON.

Paste both at the top of [`src/lib/searchAgent.js`](src/lib/searchAgent.js) as
`GOOGLE_KEY` and `GOOGLE_CX` (or set `VITE_GOOGLE_KEY` / `VITE_GOOGLE_CX` at
build time) and every press becomes a real Google Images search for the gift's
title. The free allowance is 100 searches a day for the whole family.

The key ships inside the page, as browser keys must, so restrict it to this
site's address under **API restrictions** in the Google console.


### The brand rule

A brand only ever appears in a gift's picture or its name when the person asked
for that brand. "Fake French tip nails" gets a plain photo of French tip nails,
not one shop's box with a logo across it; "Rhode peptide lip treatment" gets
Rhode, because that is what was asked for. Anything plugged in at stage 1 should
be told the same thing.

### The catalog

All 50 items from the list document were looked up ahead of time by web-search
agents and live in `src/data/catalog.js` --- clean name, preference note, real
product page, real product photo from the shop's own CDN. It is keyed by the
document's original wording, so redoing that research only touches that one
file. If a shop ever stops serving a photo, the card falls back to the drawn
placeholder rather than showing a broken image.

## Make this page yours

At the foot of **My Profile** there is a short questionnaire that rebuilds
*your own view* of the site and nobody else's:

1. **Up to two colours.** They become your buttons, headings and highlights ---
   and the whole page: a wash of those colours across the background, a slow
   aurora drifting over it, your header repainted in them, and every card turned
   to frosted glass so the scene behind keeps showing through.
   Drawn clipart in those colours --- stars, hearts, gifts, baubles,
   snowflakes, candy canes, gems, balloons --- drifts across the page as well,
   which is how the colours reach every corner: emoji cannot be recoloured,
   shapes can.
2. **Three things for your background.** Each word becomes a whole flock, not a
   sprite: things rise like bubbles, drift across on the breeze, swing in slow
   orbits, sway and spin. They are spread over three depths --- far ones small,
   faint and slow; near ones big, bold and quick --- so the page has real depth.
   Every word becomes a picture --- about 350 words are recognised outright, and
   anything else gets a bright stand-in (a star, a rainbow, a disco ball),
   picked consistently so your scene is always the same scene. No text ever
   floats in the background.
3. **One special something.** It sweeps across the page on a long curve,
   trailing sparks, over and over.

Coloured orbs breathe behind the lot and twinkles shimmer through it. The layout
is seeded from your own words, so your scene is always yours --- same words,
same scene, different from everybody else's. Saving sets off confetti in your
colours.

It is all CSS transforms and opacity: nothing takes a click, nothing touches
anyone's list, nobody else sees it, and it all holds still for anyone browsing
with "reduce motion" on. "Back to default" puts everything back. The
word-to-picture list lives in `src/data/motifs.js`.

## Styling

`src/data/profiles.js` is the whole look of the signed-in site. Each person
carries two accent colors, a background texture, a heading font, how round their
cards are, and a motif that sits beside their page titles; everything else reads
those through CSS variables. Restyling someone is an edit to that file alone.
The base palette --- cream paper, candy-cane red, fir green, gold trim --- lives
at the top of `src/styles.css`.

## Where the data lives

There is **one shared board**, and it is already running --- nobody has to sign
up, log in, or set anything up. Open the site and you are on it.

Everything anyone adds, edits, claims or deletes is written to that board the
moment it happens, and every open tab re-reads it every five seconds, so a gift
Alyla adds on her phone turns up on Mom's laptop by itself. The board lives on a
server, not inside the site, so the site can be rebuilt and redeployed as often
as you like without touching a single list. `localStorage` is only a cache, so a
tab paints instantly and keeps working if the network blips.

It is hosted on [textdb.dev](https://textdb.dev) --- a free plain-text store
that needs no account and no API key --- under one long random key
(`src/lib/remote.js`). That key is what keeps the board private: it is not
guessable, but anyone who had it could read or write the board, so treat it like
a door key rather than a password. Nothing in the lists is secret from the
family anyway --- the point of the site is that everyone reads everyone else's.

Writes are read-modify-write and queued one at a time, so two people changing
different gifts in the same minute do not overwrite each other. A blank or
failed read never wipes a board that is known to have things on it.

The footer always says where you stand: *Shared board*, *Connecting…*, or
*Can't reach the shared board* (in which case your changes are kept in this
browser and are not lost).

### Photos live in their own documents

The store holds 1 MiB per document, and the board is one document. Photos used
to be kept inside it as base64 --- six profile pictures were enough to fill it,
and a full board refuses every save, which looks exactly like "my changes don't
work".

So a photo now goes in a document of its own and the board keeps only a
reference, `photo:xp-…`. The key is built from the board's own key plus a hash
of what the picture belongs to, so it is stable and no more guessable than the
board itself. Photos are fetched once and kept in the browser afterwards, so
they appear instantly and survive a dropped connection.

Anything still stored the old way moves out by itself the first time somebody
opens the site. The drawn wrapped-present cards stay where they are: they are
SVG and weigh almost nothing.

### The 1 MiB ceiling, as it was

The store holds **1 MiB per document**, and the board is one document. Photos
are what fill it: a few profile pictures straight off a phone will do it alone.
Once the board is full the store refuses every further save with "payload too
large", which looks exactly like "my changes don't work" --- the change appears
on screen and is gone at the next read.

So: uploads are kept small (profile pictures 320px, gift photos 480px, both
JPEG), a save that would exceed the ceiling fails with a message that says so,
and **My Profile → Is everything saving?** shows how much room is left plus a
**Make room** button that re-saves every photo on the board smaller. In testing
that took a board from 441KB to 38KB with every gift and photo still in place.

### If the family ever outgrows it

Set `VITE_FIREBASE_DB`, or `FIREBASE_DB` in `src/lib/remote.js`, to a Firebase
Realtime Database URL and that takes over instead --- same data, same behaviour,
but with real accounts and rules if you ever want them.

### Whose photo is it

A photo the search agent found carries a faint line along the bottom of the
picture: **Warning! Default image by AI agent**. On your own list each of those
has an **Approve this photo** checkbox --- tick it and the line disappears from
everyone else's view of your list, though you still see it on yours. Upload your
own photo and there is no line and no checkbox, because nothing was guessed.

### When photos and names improve

Catalog updates flow into the live board automatically, so everyone gets the
better photo. Gifts somebody has edited by hand are left alone.

## Deploying

`.github/workflows/deploy.yml` builds and publishes to GitHub Pages on every
push to `main` (enable Pages → Source: GitHub Actions in the repo settings).

## Still to come

- The per-profile look and feel (each profile carries placeholder colors today).
- A shared backend so everyone sees the same board.
- A real search endpoint for the elf.
