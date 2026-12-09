#!/usr/bin/env bash
# Installs the released bundle on an emulator, loads the sample garden and takes real device screenshots.
set -euo pipefail
PKG=com.gatheringmoss.germinote
OUT="$RUNNER_TEMP/captures"; mkdir -p "$OUT"
adb root; adb wait-for-device
adb shell wm size 1080x2340; adb shell wm density 420
adb shell settings put global hide_error_dialogs 1
for s in window_animation_scale transition_animation_scale animator_duration_scale; do adb shell settings put global $s 0; done
# No network, so the sample forecast stays on screen. Clock matches the renderings.
adb shell cmd connectivity airplane-mode enable
adb shell settings put global auto_time 0
adb shell settings put global auto_time_zone 0
adb shell setprop persist.sys.timezone America/New_York
adb shell date 040611002027.00
adb install -r "$RUNNER_TEMP/universal.apk"
adb logcat -c
trap 'adb logcat -d > "$OUT/logcat.txt"; grep -E "FATAL|AndroidRuntime|ReactNative|germinote|Fatal signal" "$OUT/logcat.txt" | tail -80' EXIT
open() { adb shell am start -W -a android.intent.action.VIEW -d "germinote://$1" "$PKG" >/dev/null; sleep "$2"; }
open / 30
adb exec-out screencap -p > "$OUT/first_launch.png"
adb shell pidof $PKG || { echo "::error::The app is not running after launch"; exit 1; }
adb shell am force-stop $PKG
DIR=/data/data/$PKG/databases
adb shell ls -la $DIR
DB="$(adb shell ls $DIR | tr -d '\r' | grep -E '^(RKStorage|AsyncStorage)$' | head -n 1)"
for f in "$DB" "$DB-wal" "$DB-shm" "$DB-journal"; do adb pull "$DIR/$f" "$RUNNER_TEMP/$f" 2>/dev/null || true; done
python3 -I scripts/capture/seed.py "$RUNNER_TEMP/$DB" scripts/capture/sample.json
OWNER="$(adb shell stat -c %u:%g $DIR | tr -d '\r')"
adb shell rm -f "$DIR/$DB-wal" "$DIR/$DB-shm" "$DIR/$DB-journal"
adb push "$RUNNER_TEMP/$DB" "$DIR/$DB"
adb shell chown "$OWNER" "$DIR/$DB"; adb shell restorecon "$DIR/$DB"
shot() { adb shell am force-stop $PKG; adb shell date 040611002027.00 >/dev/null; open "$2" 12; adb shell pidof $PKG >/dev/null || { echo "::error::The app crashed on $2"; exit 1; }; adb exec-out screencap -p > "$OUT/$1.png"; echo "$1 $(wc -c < "$OUT/$1.png") bytes"; }
shot device_01_home_countdowns /
shot device_02_season_calendar /calendar
shot device_03_tray_map /tray/t1
shot device_04_crop_detail /crop/tomato
shot device_05_hydro_dashboard /hydro
shot device_06_paywall /paywall
if adb logcat -d | grep -E -A12 "FATAL EXCEPTION|Fatal signal"; then echo "::error::A crash appears in the log"; exit 1; fi
