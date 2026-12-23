# Changes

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
