# Save QA script

Run on the release build, in order. Record pass/fail per step; a single fail blocks release.

1. **Earn → spend → reload.** Earn currency and progress, spend part of the currency, reload. Progress and post-spend balance must both survive. (Catches aggregate-score merge rollback.)
2. **Fresh profile restore.** Clear local storage / use a new browser profile, sign in, confirm cloud save restores progress, unlocks, and settings.
3. **Two devices offline.** Play on device A and B while both offline, earning different progress and spending differently. Reconnect both. Merged state must keep both devices' progress and reflect both spends.
4. **Deletion across devices.** Delete/reset something on A, sync, confirm it stays deleted on B after B syncs. (Catches union-without-tombstone resurrection.)
5. **Corrupted local save.** Truncate or garble the local save, reload. Game must recover from cloud or start clean with a clear message — never crash-loop.
6. **Load failure must not overwrite.** Block the cloud endpoint, play and save locally, unblock, sync. Cloud progress from before must merge, not be replaced by the offline session alone.
7. **Old schema migration.** Load a save written by the oldest shipped schema version; confirm migration and that no field is lost.
8. **Clock skew.** Set a device clock one day ahead, change a setting there, then change it on a correct-clock device and sync. The later real change should win under logical-clock rules.
