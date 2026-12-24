# Changes

## 24 December 2026, usernames people already have

- **Underscores and numbers anywhere:** `_asha`, `asha_`, `a__b` and `9lives` were refused. They work now, as on Instagram. A dot still can't be first, last or doubled.
- **A typed @** in front of the name is dropped, at sign-up and at log-in.
- Rules: `usernameSchema` in `packages/shared/src/schemas.ts`.

## 24 December 2026, choose a pod by its number

- **Booking starts with a number box.** It holds a random free pod, and people can type any number from 1 to 100,000. The page says at once if it's free, and offers the closest free one if it isn't.
- **By a window, By the engines, Near Pod 069 and Random** fill in the box. Nothing is held until "Take pod …" is pressed. Tapping the ship works as before.
- **Quick by design:** the page checks numbers itself with the list it already has for the drawing (`pages/book/findPod.ts`), and the server looks up one row (about a millionth of a second).
- **A nearly full ship:** "pick one for me" gave up after 64 guesses and said the ship was full, half of the time with 99% booked. It now always finds the last free pod (`apps/api/test/fullship.test.ts`).
- **Country:** the account keeps the country a passenger last opened the site from (Cloudflare's `CF-IPCountry`). It is in the data people can download and on the privacy page, and never shown on the site.

## 24 December 2026, found by name

- **The name as people type it.** "Ark100K" is now in the home page's title, description and text, on the About page, and in the data for search engines (`SPELLINGS` in `build/site.ts`).
- **Home:** the headline names the ship, and a short "What is ARK-100K?" sits near the end.
- **Bing, Yandex and others** are told about changed pages after every website release (`scripts/indexnow.mjs`). Google doesn't take part in that: it reads the sitemap.
- **Part 1** links to its own video. Add `youtube` in `content/episodes.ts` for the next ones.

## 24 December 2026, places for ads

Nothing shows, and the home page keeps its full first screen, until the AdSense slots are set.
- **Home page:** one at the bottom of the first screen, one after the rooms and one after the story.
- **Written pages:** one between two sections and one at the end. The story pages have only the last one.
- **The ship** and **Crew:** one below the text.
- **No ads** on the 3D views, booking, log-in, your pod, boarding passes, About, Contact, Privacy and Terms.
- **Fixed sizes.** Nothing moves when an ad loads. A place without an ad closes.
- See the places on your own computer: `VITE_ADS_PREVIEW=1`.

## 24 December 2026, search engines

- **Titles and descriptions** say what people search for, such as "How long would it take to get to Kepler-452b?".
- **Structured data** on every public page: what the site is, who makes it, where a page sits, and for written pages the picture and dates.
- **Written pages** show who made them, when they last changed, and a link back up. Change `updated` in `lib/pages.ts` when you change a text. The sitemap uses the same date.
- **Home** links to the six science pages.
- **Link previews:** jobs, episodes, science pages and Pod 069 have a picture of their own.
- Cloudflare's own `pages.dev` copies stay out of search results.
- `VITE_GOOGLE_SEARCH_CODE` adds Google Search Console's ownership tag.

## 24 December 2026, ready for AdSense

- **Six science pages** under `/science`: sleeping for years, the distance, gravity, food, air and water, and how many people a colony needs. Each lists its sources and says what the story made up. They are in the menu and linked from the story, the rooms and the jobs.
- **The ship, the crew and the story page** have proper text now, not only pictures.
- **`/ship` and `/book`** stay out of search results. They are tools with hardly any words. Everything on them works as before.
- **Publisher id:** setting `VITE_ADSENSE_CLIENT` writes `ads.txt` and puts Google's ownership tag on every page. Ads still wait for a slot id.

## 24 December 2026, bug fixes

- **Pod lights:** 069 has a light of its own, so 068, 070 and the pods around them light up beside it. The other pods keep their place, give or take one light, except one group of 21 that traded places with them.
- **Lights show at once.** The page used to throw away its first list of booked pods and wait 20 to 30 seconds.
- **Doors** put you at the door you came through, looking into the room.
- **Walking** stops when you let go, whatever else is held down.
- **Rooms** switch to Lite on slow devices too, and the next pages start light.
- **X-ray deck lines** end at the hull.
- **Engines** are on from day 2 of the story (`storyDay` in `packages/shared/src/canon.ts`), and you can see them glow. Before, the flames were hidden inside the platform.
- Cloudflare's visitor statistics are no longer blocked. The privacy page mentions them.
- The email address is left out of the finished HTML, where Cloudflare scrambled it.

## 24 December 2026, pages to read

- **22 written pages:** the nine rooms, the eight jobs (`/crew/<job>`), both episodes (`/story`), Pod 069, Kepler-452b and how the ship was built. Rooms show their text below the 3D view.
- **About and Contact pages**, linked in the footer.
- **Finished HTML:** the build writes the words of every public page into its file, so they are there before any script runs. Personal pages stay empty.
- **Privacy page:** Google's ad cookies and how to opt out, and the right hosting company.
- **Ad boxes** are gone until the AdSense values are set.
- The 3D view pauses while you read below it.

## 24 December 2026

**One passenger, one pod, for good**
- A booked pod is final. Before, "Book" let a passenger move as often as they liked, and every move printed a new boarding pass and broke the link on the old one. `POST /pods/move` is gone.
- Passengers with a pod see it on the booking page, with a button to their pass. "Book" is gone from their menu.
- Nobody can sign up for a second account while logged in, and passengers can't hold extra seats.
- `name+2@gmail.com` and `n.a.m.e@gmail.com` count as one inbox, so they get one pod. Older accounts are brought along once, on the next start.
- Logged out on a browser that already boarded: the booking page asks you to log in before it offers another pod.

**The pass always shows what you picked**
- A slow email or a new code no longer ends in a random pod and the job "Library".
- Changing the pod while the code is on its way books the new one.
- A mistyped email can be corrected without "That username is taken".

Database migration 5 (an index) runs by itself on the next start.

## 2.0.0

Everything from v1 and patches 1 to 4 is in here, plus:

**Boarding pass**
- Booking ends with a boarding pass that prints out of a slot: passenger, pod, deck, job, passenger number, date, QR code.
- "Share my pass" makes a story-sized picture. "Copy link" gives `/p/<pod>`, where a friend sees the pass and can take the free pod next door.
- The first 1,000 passengers get a "Founding crew" stamp.
- "Show my name to others" sits next to the pass, off until you turn it on. Under-18 names stay hidden.
- The pass page shows who sleeps on either side.

**Own 3D pictures**
- Nine new posters rendered in Blender: eight jobs with their own crew member, and Pod 069. They replace the pictures taken from the reels.
- The ship is cut open in 3D on the home page. Each lit room is a door to the walkable room.
- "The ship" page uses the same 3D model.

**Easier to use**
- Booking is four short screens: pod, job, you, email. One main button on each.
- A link to one pod offers exactly that pod.
- Buttons and fields change height with the device: 52px on phones, 50px on tablets, 47px with a mouse.
- "My pod" is now the pass plus one quiet list of settings.

**Under the hood**
- Database migration 4 (passenger numbers) runs by itself on the next start.
- New public endpoint: `GET /api/v1/ship/pass/:pod`.

## 1.0.0 and patches 1 to 4

First version, Windows install fix, 3D rooms, separate visit and booking, secrets layout, and the hosting fixes needed to go live (see `docs/DEPLOY.md`).
