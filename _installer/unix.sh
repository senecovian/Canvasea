#!/bin/sh
set -eu

here=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)
repo=$(dirname "$here")
os=$(uname -s)
data=${XDG_DATA_HOME:-$HOME/.local/share}
SUDO=

case $os in
  Darwin)
    dest="$HOME/Library/Application Support/Canvasea"
    copy="$dest/Firefox.app"
    home="$copy/Contents/Resources"
    launcher="$HOME/Applications/Canvasea.app"
    ;;
  Linux)
    dest="$data/canvasea"
    copy="$dest/firefox"
    home="$copy"
    launcher="$data/applications/canvasea.desktop"
    ;;
  *) echo "Unsupported system: $os" >&2; exit 1 ;;
esac

fail() { echo "$1" >&2; exit 1; }

ask() { printf '%s ' "$1"; read -r reply || fail 'Nothing was entered.'; }

choose() {
  printf '\n%s\n' "$1"
  shift
  count=0
  for option do
    count=$((count + 1))
    printf '  %s) %s\n' "$count" "$option"
  done
  while :; do
    ask 'Type a number and press Enter:'
    case $reply in
      [1-9]) if [ "$reply" -le "$count" ]; then return; fi ;;
    esac
  done
}

use_sudo() { if [ -w "$1" ]; then SUDO=; else SUDO=sudo; fi; }

clear_canvasea() {
  [ -f "$1/omni.ja" ] || return 0
  use_sudo "$1"
  $SUDO rm -rf "$1/canvasea" "$1/canvasea.new" "$1/canvasea.cfg" "$1/defaults/pref/canvasea-autoconfig.js" "$1/browser/.purgecaches"
}

add_canvasea() {
  stage=$(mktemp -d)
  mkdir -p "$stage/canvasea" "$stage/defaults/pref"
  (cd "$repo/src" && find . -type f \( -name '*.mjs' -o -name '*.css' -o -name '*.svg' -o -name canvasea.js \) ! -path './test/*') |
    while IFS= read -r file; do
      mkdir -p "$stage/canvasea/$(dirname "$file")"
      cp "$repo/src/$file" "$stage/canvasea/$file"
    done
  printf 'content canvasea ./\n' > "$stage/canvasea/chrome.manifest"
  cp "$repo/loader/canvasea.cfg" "$stage/canvasea.cfg"
  cp "$repo/loader/autoconfig.js" "$stage/defaults/pref/canvasea-autoconfig.js"
  clear_canvasea "$1"
  use_sudo "$1"
  $SUDO cp -R "$stage/canvasea" "$stage/canvasea.cfg" "$1/"
  $SUDO mkdir -p "$1/defaults/pref"
  $SUDO cp "$stage/defaults/pref/canvasea-autoconfig.js" "$1/defaults/pref/"
  $SUDO chmod -R a+rX "$1/canvasea" "$1/canvasea.cfg" "$1/defaults/pref/canvasea-autoconfig.js"
  $SUDO touch "$1/browser/.purgecaches"
  rm -rf "$stage"
}

find_firefox() {
  if [ "$os" = Darwin ]; then
    for dir in "/Applications/Firefox.app" "$HOME/Applications/Firefox.app" "/Applications/Firefox ESR.app"; do
      if [ -f "$dir/Contents/Resources/omni.ja" ]; then printf '%s' "$dir/Contents/Resources"; return; fi
    done
  else
    bin=$(command -v firefox || command -v firefox-esr || true)
    real=
    if [ -n "$bin" ]; then real=$(dirname "$(readlink -f "$bin")"); fi
    for dir in "$real" /usr/lib/firefox /usr/lib64/firefox /usr/lib/firefox-esr /opt/firefox; do
      if [ -n "$dir" ] && [ "$dir" != "$home" ] && [ -f "$dir/omni.ja" ]; then printf '%s' "$dir"; return; fi
    done
  fi
}

assert_closed() {
  while pgrep -f "$copy/" >/dev/null 2>&1; do
    choose 'Canvasea is still running.' 'I closed it, continue' 'Close it for me'
    if [ "$reply" = 2 ]; then
      pkill -f "$copy/" || true
      sleep 1
    fi
  done
}

checksum() {
  if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1"; else shasum -a 256 "$1"; fi | awk '{ print $1 }'
}

download() {
  command -v curl >/dev/null 2>&1 || fail 'Please install curl first.'
  product=firefox-latest-ssl
  if [ "$channel" = esr ]; then product=firefox-esr-latest-ssl; fi
  if [ "$os" = Darwin ]; then
    target=osx
  else
    case $(uname -m) in
      x86_64) target=linux64 ;;
      aarch64 | arm64) target=linux64-aarch64 ;;
      *) fail "Unsupported processor: $(uname -m)" ;;
    esac
  fi
  source=$(curl -fsSIL -o /dev/null -w '%{url_effective}' "https://download.mozilla.org/?product=$product&os=$target&lang=en-US")
  path=${source#*/pub/firefox/releases/}
  [ "$path" != "$source" ] || fail 'Unknown Firefox download address.'
  version=${path%%/*}
  file=$(printf '%s' "${path#*/}" | sed 's/%20/ /g')
  tmp=$(mktemp -d)
  echo 'Downloading Firefox from Mozilla...'
  curl -fL -o "$tmp/firefox" "$source"
  echo 'Checking the download...'
  curl -fsSL -o "$tmp/SHA256SUMS" "https://archive.mozilla.org/pub/firefox/releases/$version/SHA256SUMS"
  expected=$(awk -v wanted="$file" '{ hash = $1; sub(/^[^ ]+  /, ""); if ($0 == wanted) print hash }' "$tmp/SHA256SUMS")
  [ -n "$expected" ] && [ "$(checksum "$tmp/firefox")" = "$expected" ] || fail "The download does not match Mozilla's checksum."
  echo 'Unpacking...'
  mkdir -p "$dest" "$tmp/out"
  if [ "$os" = Darwin ]; then
    mv "$tmp/firefox" "$tmp/firefox.dmg"
    hdiutil attach -quiet -nobrowse -readonly -mountpoint "$tmp/mnt" "$tmp/firefox.dmg"
    for app in "$tmp"/mnt/*.app; do ditto "$app" "$tmp/out/Firefox.app"; done
    hdiutil detach -quiet "$tmp/mnt"
    new="$tmp/out/Firefox.app"
  else
    tar -xf "$tmp/firefox" -C "$tmp/out"
    new="$tmp/out/firefox"
  fi
  [ -d "$new" ] || fail 'Unpacking Firefox failed.'
  rm -rf "$copy"
  mv "$new" "$copy"
  printf '%s\n' "$channel" > "$dest/channel"
  rm -rf "$tmp"
}

write_launcher() {
  profile="$dest/Profile"
  if [ "$channel" = esr ]; then profile="$dest/Profile-esr"; fi
  if [ "$os" = Darwin ]; then
    mkdir -p "$launcher/Contents/MacOS"
    printf '#!/bin/sh\nexec open -n "%s" --args --profile "%s"\n' "$copy" "$profile" > "$launcher/Contents/MacOS/canvasea"
    chmod +x "$launcher/Contents/MacOS/canvasea"
    cat > "$launcher/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>canvasea</string>
<key>CFBundleIdentifier</key><string>io.github.senecovian.canvasea</string>
<key>CFBundleName</key><string>Canvasea</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>LSUIElement</key><true/>
</dict></plist>
PLIST
    echo "Done. Open Canvasea from $launcher."
  else
    mkdir -p "$(dirname "$launcher")"
    cp "$repo/src/icon.svg" "$dest/icon.svg"
    cat > "$launcher" <<ENTRY
[Desktop Entry]
Type=Application
Name=Canvasea
Exec="$copy/firefox" --profile "$profile" --class Canvasea %u
Icon=$dest/icon.svg
StartupWMClass=Canvasea
Categories=Network;WebBrowser;
ENTRY
    echo "Done. Open Canvasea from your app menu, or run: \"$copy/firefox\" --profile \"$profile\""
  fi
}

install_copy() {
  assert_closed
  if [ ! -f "$home/omni.ja" ] || [ "$(cat "$dest/channel" 2>/dev/null || true)" != "$channel" ]; then download; fi
  add_canvasea "$home"
  write_launcher
}

add_to_existing() {
  dir=${firefox_dir:-$(find_firefox)}
  if [ -z "$dir" ]; then
    ask 'Firefox was not found. Enter the folder that holds omni.ja:'
    dir=$reply
  fi
  if [ -f "$dir/Contents/Resources/omni.ja" ]; then dir="$dir/Contents/Resources"; fi
  [ -f "$dir/omni.ja" ] || fail "No Firefox in $dir. Snap and Flatpak versions cannot be changed; use the separate copy."
  case $dir in /snap/* | /var/lib/flatpak/*) fail 'Snap and Flatpak versions cannot be changed; use the separate copy.' ;; esac
  if grep -ls 'general\.config\.filename' "$dir"/defaults/pref/*.js 2>/dev/null | grep -qv 'canvasea-autoconfig\.js$'; then
    fail 'That Firefox already loads another startup configuration. Use the separate copy.'
  fi
  add_canvasea "$dir"
  mkdir -p "$dest"
  grep -qxF "$dir" "$dest/applied.txt" 2>/dev/null || printf '%s\n' "$dir" >> "$dest/applied.txt"
  echo "Done. Restart Firefox. Canvasea was added to $dir."
}

remove_all() {
  { cat "$dest/applied.txt" 2>/dev/null || true; printf '%s\n' "$firefox_dir"; find_firefox; echo; } | sort -u > "${TMPDIR:-/tmp}/canvasea-targets.$$"
  while IFS= read -r dir <&3; do
    if [ -n "$dir" ] && [ -f "$dir/canvasea.cfg" ]; then
      clear_canvasea "$dir"
      echo "Removed from $dir. Restart Firefox."
    fi
  done 3< "${TMPDIR:-/tmp}/canvasea-targets.$$"
  rm -f "${TMPDIR:-/tmp}/canvasea-targets.$$"
  assert_closed
  rm -rf "$copy" "$launcher" "$dest/channel" "$dest/applied.txt" "$dest/icon.svg"
  if [ -d "$dest/Profile" ] || [ -d "$dest/Profile-esr" ]; then
    choose 'Your Canvasea bookmarks, history and passwords:' 'Keep them' 'Delete them'
    if [ "$reply" = 2 ]; then rm -rf "$dest/Profile" "$dest/Profile-esr"; fi
  fi
  rmdir "$dest" 2>/dev/null || true
  echo 'Canvasea removed.'
}

mode=${1:-}
channel=
firefox_dir=
case $mode in
  new) channel=${2:-} ;;
  existing | remove) firefox_dir=${2:-} ;;
  '')
    choose 'Canvasea' 'Install a separate copy of Firefox with Canvasea (recommended)' 'Add Canvasea to the Firefox you already have' 'Remove Canvasea'
    case $reply in
      1) mode=new ;;
      2)
        mode=existing
        choose 'This changes every profile of that Firefox.' 'Continue' 'Cancel'
        [ "$reply" = 1 ] || exit 0
        ;;
      3) mode=remove ;;
    esac
    ;;
  *) fail 'Usage: [new [latest|esr] | existing [firefox-folder] | remove [firefox-folder]]' ;;
esac
if [ "$mode" = new ] && [ -z "$channel" ]; then
  choose 'Which Firefox?' 'Latest (recommended)' 'ESR (changes less often)'
  if [ "$reply" = 2 ]; then channel=esr; else channel=latest; fi
fi
case $mode in
  new)
    case $channel in latest | esr) install_copy ;; *) fail 'Channel must be latest or esr.' ;; esac
    ;;
  existing) add_to_existing ;;
  remove) remove_all ;;
esac
