# Android build 6 (versionCode 6): repair wave after the independent audit of build 5

## What this wave repairs (audit items 1 to 8)
1. Saved hydro mix log stays readable on every plan. Only new Pro work is gated. Render test added for a lapsed hydro user.
2. An empty store answer never erases a purchase. Only a definite inactive answer, or the trust bound (35 days monthly, 372 days annual), ends Pro. EMPTY_GRACE is gone and the test now asserts the opposite.
3. A copy of unreadable garden bytes is claimed only after it is written and read back. If the copy fails, nothing is ever written over the original and the screen says so. A failed ordinary save now shows a banner at the top of every screen.
4. The rain warning claim is removed from the paywall and the plan text. No rain alert exists in code, so none is sold.
5. Every uses-permission in the finished bundle is now read (XML parse) and checked against an allow list. The 20 badge, launcher, c2dm and install referrer permissions are blocked in app.json. The remaining requests and the live code path for each: INTERNET and ACCESS_NETWORK_STATE (weather and store calls), POST_NOTIFICATIONS, VIBRATE, WAKE_LOCK and RECEIVE_BOOT_COMPLETED (local frost and sowing notices rescheduled after a restart), FOREGROUND_SERVICE (the background task that refreshes notices), CAMERA (batch photos, src/services/files.ts), com.android.vending.BILLING (Pro purchase). DUMP and BIND_JOB_SERVICE are component guard attributes, not requests. Firebase messaging components may remain in the manifest as library defaults with no sender configured and no code path; they request nothing.
6. Heat now holds hardening off (a day at or above the crop's heat limit holds the plants in). Test uses 110 degrees.
7. A saved place from an earlier build is revalidated on load with the same station rules as setup. A saved San Juan, Hilo or military ZIP is cleared and the home screen says why. Good places are rebuilt from the table. Tests cover all three.
8. This list.

## ZIP scan, all 42,249 ZIP codes through the real season code
Before (build 4 and earlier): 5,182 ZIPs had unordered 32 degree ranges (3,586 spring, 5,109 fall).
After: 0 unordered. 41,284 ZIPs get dates. 965 stop plainly: 343 military, 217 territory, 18 with no freeze records, 1 bad coordinate, the rest too far from a station or on a mountain station.

## Fix list items NOT done
The full list file is no longer on disk. Items 1 to 18, 22, 26 and 27 are numbered from my notes; the rest are named by title.
- 8: US boundary words in app and listing copy. The app stops military and territory ZIPs plainly. Listing words are for the desk.
- 11: crop source and version rows, variety maturity, labeled estimates (only the one bed count method is done).
- 12: cold limits for crops other than basil, place versus stage. The rain alert claim was removed, not built.
- 15: local nights and the partial day label are only partly done. Sustained wind and gusts are separated.
- 16: weather journal background update and backfill with coverage.
- 17: proof of notice delivery after reboot on a physical phone, Android exact alarm policy, denied permission paths. Turning notices off now cancels scheduled ones and duplicates are removed.
- Event dates and edits.
- Delete undo.
- Backup and import.
- Hydro crop identity and EC and pH targets.
- Nutrient mix label rates (rates are labeled starting rates, not verified against any bottle).
- Top up math.
- Hydro dates and timers.
- Soil station limit audit.
- Claim test sheet.
- Photo and print error catching.
- Tray reconcile.
- Units.
- Crop search, date picker and accessibility.
- Journey tests.

Partly done: 26 (permissions blocked and verified, Firebase components left inert).
Done: 1 to 5, 6, 7, 9, 10, 13, 14, 18, 22, 27.

## Standing flags
FREE_BATCHES is 6 and is NOT RULED by Phil. One constant, src/core/plan.ts. It is not a blocker.
Run: 102 unit and screen render tests, TypeScript check, bundle check and emulator gate in CI. Not run: any physical phone, any store console.
