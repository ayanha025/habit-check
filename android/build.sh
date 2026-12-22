#!/bin/bash
# 습관 앱 안드로이드 APK 만들기 (Gradle 없이).  사용: android/build.sh [--install]
# 필요: openjdk@17, Android build-tools 36.0.0 · platform 36.  다른 자리면 JAVA_HOME · ANDROID_SDK 로 알려 준다.
# signing/ 의 열쇠를 잃어버리면 업데이트 설치가 안 되고, 앱을 지웠다 깔아야 해서 기록이 사라진다.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$HERE/.." && pwd)"
export JAVA_HOME="${JAVA_HOME:-/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home}"
export PATH="$JAVA_HOME/bin:$PATH"
SDK="${ANDROID_SDK:-/opt/homebrew/share/android-commandlinetools}"
BT="$SDK/build-tools/36.0.0"; JAR="$SDK/platforms/android-36/android.jar"
OUT="$HERE/build"; KEYS="$HERE/signing"
rm -rf "$OUT"; mkdir -p "$OUT"/{gen,classes,dex,res,assets}
cp -R "$HERE/res/." "$OUT/res/"

(cd "$ROOT" && npm run build >/dev/null)
cp -R "$HERE/../dist" "$OUT/assets/www"
node "$HERE/icon.mjs" "$OUT/res"

# 저장소를 옮기기 전 판(367)보다 늘 크게
CODE="$((1000 + $(git -C "$ROOT" rev-list --count HEAD)))"
"$BT/aapt2" compile --dir "$OUT/res" -o "$OUT/res.zip"
"$BT/aapt2" link -o "$OUT/base.apk" --manifest "$HERE/AndroidManifest.xml" -I "$JAR" -A "$OUT/assets" --java "$OUT/gen" \
  --version-code "$CODE" --version-name "1.0.$CODE" "$OUT/res.zip"
javac -Xlint:-options -encoding UTF-8 --release 11 -classpath "$JAR" -d "$OUT/classes" $(find "$HERE/src" "$OUT/gen" -name '*.java')
"$BT/d8" --release --min-api 26 --lib "$JAR" --output "$OUT/dex" $(find "$OUT/classes" -name '*.class')
(cd "$OUT/dex" && zip -q -j "$OUT/base.apk" classes.dex)
"$BT/zipalign" -f 4 "$OUT/base.apk" "$OUT/aligned.apk"

if [ ! -f "$KEYS/habit.keystore" ]; then
  mkdir -p "$KEYS"; chmod 700 "$KEYS"
  (umask 077; openssl rand -hex 24 > "$KEYS/password")
  keytool -genkeypair -keystore "$KEYS/habit.keystore" -storepass:file "$KEYS/password" -alias habit \
    -keyalg RSA -keysize 2048 -validity 36500 -dname "CN=habit" 2>/dev/null
  echo "서명 열쇠를 새로 만들었어요: $KEYS (따로 보관하세요)"
fi
"$BT/apksigner" sign --ks "$KEYS/habit.keystore" --ks-pass "file:$KEYS/password" --out "$OUT/habit.apk" "$OUT/aligned.apk"
"$BT/apksigner" verify "$OUT/habit.apk"
echo "APK: $OUT/habit.apk ($(du -h "$OUT/habit.apk" | cut -f1), 1.0.$CODE)"
if [ "${1:-}" = "--install" ]; then adb install -r "$OUT/habit.apk"; fi
