#!/usr/bin/env bash
# Verifies a built Android App Bundle. Prints package, versionCode, versionName, the production JS
# check and the signing check. Exits 1 if anything is off. Never prints keystore secrets.
# Usage: android-verify.sh app-release.aab com.gatheringmoss.germinote 1 1.0.0 path/to/bundletool.jar
set -euo pipefail
AAB="$1"; WANT_PKG="$2"; WANT_CODE="$3"; WANT_NAME="$4"; BT="$5"
WANT_SHA1="EC:53:B8:CC:62:29:4A:3F:05:51:A4:85:27:10:E1:95:DF:C1:FD:A5"
FAIL=0
bt() { java -jar "$BT" "$@"; }
echo "AAB: $(basename "$AAB")  size: $(wc -c < "$AAB") bytes  sha256: $(sha256sum "$AAB" | cut -d' ' -f1)"

PKG="$(bt dump manifest --bundle "$AAB" --xpath /manifest/@package)"
CODE="$(bt dump manifest --bundle "$AAB" --xpath /manifest/@android:versionCode)"
NAME="$(bt dump manifest --bundle "$AAB" --xpath /manifest/@android:versionName)"
echo "package:     $PKG"; echo "versionCode: $CODE"; echo "versionName: $NAME"
[ "$PKG" = "$WANT_PKG" ]   || { echo "FAIL: package is not $WANT_PKG"; FAIL=1; }
[ "$CODE" = "$WANT_CODE" ] || { echo "FAIL: versionCode is not $WANT_CODE"; FAIL=1; }
[ "$NAME" = "$WANT_NAME" ] || { echo "FAIL: versionName is not $WANT_NAME"; FAIL=1; }

DEBUGGABLE="$(bt dump manifest --bundle "$AAB" --xpath /manifest/application/@android:debuggable 2>/dev/null || true)"
if [ "$DEBUGGABLE" = "true" ]; then echo "FAIL: bundle is debuggable"; FAIL=1; else echo "debuggable:  no"; fi

echo "== permissions (every uses-permission in the finished bundle)"
MANIFEST="$(bt dump manifest --bundle "$AAB")"
printf '%s\n' "$MANIFEST" > "${REPORT:-/tmp}/manifest.xml" 2>/dev/null || true
USES="$(printf '%s' "$MANIFEST" | python3 -c '
import sys, xml.etree.ElementTree as ET
A = "{http://schemas.android.com/apk/res/android}name"
root = ET.fromstring(sys.stdin.read())
names = sorted({e.get(A) for e in root.iter() if e.tag in ("uses-permission", "uses-permission-sdk-23", "uses-permission-sdk-m")} - {None})
print("\n".join(names))
')"
printf '%s\n' "$USES"
echo "-- component guards (android:permission attributes, not requests): $(printf '%s' "$MANIFEST" | grep -o 'android:permission="[^"]*"' | sed 's/.*="//;s/"//' | sort -u | tr '\n' ' ')"
ALLOWED="android.permission.ACCESS_NETWORK_STATE android.permission.CAMERA android.permission.FOREGROUND_SERVICE android.permission.INTERNET android.permission.POST_NOTIFICATIONS android.permission.RECEIVE_BOOT_COMPLETED android.permission.VIBRATE android.permission.WAKE_LOCK com.android.vending.BILLING com.gatheringmoss.germinote.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION"
COUNT=0
for P in $USES; do
  COUNT=$((COUNT+1))
  case " $ALLOWED " in *" $P "*) ;; *) echo "FAIL: uses-permission $P is not on the allowed list"; FAIL=1 ;; esac
done
echo "uses-permission count: $COUNT"
[ "$COUNT" -gt 0 ] || { echo "FAIL: no uses-permission read from the bundle"; FAIL=1; }

echo "== production JS"
JS="$(unzip -Z1 "$AAB" | grep -E '^base/assets/(index\.android\.bundle|.*\.hbc)$' | head -n 1 || true)"
if [ -z "$JS" ]; then echo "FAIL: no JS bundle in base/assets"; FAIL=1; else
  # Never pipe into grep -q or head: they close the pipe early, and with pipefail that shows up as a false
  # failure (this failed runs 1 and 2 of the workflow). Use files or here-strings instead.
  TMP="$(mktemp -d)"
  unzip -p "$AAB" "$JS" > "$TMP/js.bin"
  SIZE="$(wc -c < "$TMP/js.bin")"
  MAGIC="$(od -An -tx1 -N4 "$TMP/js.bin" | tr -d " \n")"
  echo "bundle:      $JS ($SIZE bytes), first bytes $MAGIC"
  [ "$MAGIC" = "c61fbc03" ] || { echo "FAIL: not Hermes bytecode (expected c61fbc03)"; FAIL=1; }
  [ "$SIZE" -gt 500000 ] || { echo "FAIL: JS bundle is suspiciously small"; FAIL=1; }
  if grep -aq "DEV MOCK" "$TMP/js.bin"; then echo "FAIL: dev mock text found in the bundle"; FAIL=1; else echo "dev mock:    absent"; fi
  for ID in com.gatheringmoss.germinote.monthly com.gatheringmoss.germinote.annual; do
    if grep -aqF "$ID" "$TMP/js.bin"; then echo "product:     $ID"; else echo "FAIL: product $ID not in the bundle"; FAIL=1; fi
  done
  if grep -aqF "api.weather.gov" "$TMP/js.bin"; then echo "weather:     api.weather.gov"; else echo "FAIL: weather service address missing"; FAIL=1; fi
  if grep -aqF "https://gatheringmoss.shop/pages/germinote-privacy-policy" "$TMP/js.bin"; then echo "privacy:     https://gatheringmoss.shop/pages/germinote-privacy-policy"; else echo "FAIL: privacy policy address missing"; FAIL=1; fi
  rm -rf "$TMP"
fi

echo "== signing"
VOUT="$(jarsigner -verify "$AAB" 2>&1 || true)"
printf '%s\n' "$VOUT" | sed -n '1,3p'
if grep -q "jar verified" <<< "$VOUT"; then echo "signature:   verified"; else echo "FAIL: signature did not verify"; FAIL=1; fi
CERT="$(keytool -printcert -jarfile "$AAB" 2>/dev/null || true)"
printf '%s\n' "$CERT" | grep -E "Owner:|SHA1:|SHA256:|Valid from:" | sed -n '1,4p' || true
if grep -qF "$WANT_SHA1" <<< "$CERT"; then echo "upload key:  matches germinote-upload fingerprint"; else echo "FAIL: signing certificate is not the germinote upload key"; FAIL=1; fi
if grep -q "Android Debug" <<< "$CERT"; then echo "FAIL: signed with the debug key"; FAIL=1; fi

[ "$FAIL" = 0 ] && echo "AAB CHECK: PASS" || { echo "AAB CHECK: FAIL"; exit 1; }
