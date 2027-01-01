#!/bin/sh
set -eu

repo=senecovian/Canvasfox
release_key='MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEAmU73nSwgcCKUR12EwZsM26XB7vOZtjascXkH5uWEAHJDOjq3LGbu6Es9+2wF3famVbGhrKHBdQtSqWbscHErq+Uzb9Pq5spY7a26eG8sIRd+UBmOZpwuY2T+UkpZamzeZsJo2SvuErNEFmh2Aeq+DvFRtCgoeM0lRzjmq24riFRo1l29t7n/L17GhyiD0z7zqh7xKTT+/zmtor4DClR7hPUphyzGEo8+hr83mtg6G+G/J7ZpkcH+WM6gRDZaJ9fCPh/QFkQU8Fu3Xq64dMAOuFIQ/+qbrsmpcGHbxQdmy47wNAs8QeQMlUN1bLW2dLWeM8rNhtBuuE2Rvs8KIrkU8Sigge/uBRAcEPsctMCNLVi50tMyw+vjdRM8R6v13jwuQla9ACOXU+LajAgECgXj1Nrkld6Nf6cgpgvfo49X8DuUO3XwD6gKR4VeesYjuL+iWzowmxTumuMoErHd2IXuccCUjH2Qy727UZUcCZoYmZXPW8pMAF/Z0JdMDeEwru31AgMBAAE='
source_dir=${CANVASFOX_SOURCE:-}
archive=${CANVASFOX_ARCHIVE:-}
os=$(uname -s)
data=${XDG_DATA_HOME:-$HOME/.local/share}
SUDO=

case $os in
  Darwin)
    dest="$HOME/Library/Application Support/Canvasfox"
    old="$HOME/Library/Application Support/Canvasea"
    old_launcher="$HOME/Applications/Canvasea.app"
    copy="$dest/Firefox.app"
    home="$copy/Contents/Resources"
    launcher="$HOME/Applications/Canvasfox.app"
    ;;
  Linux)
    dest="$data/canvasfox"
    old="$data/canvasea"
    old_launcher="$data/applications/canvasea.desktop"
    copy="$dest/firefox"
    home="$copy"
    launcher="$data/applications/canvasfox.desktop"
    ;;
  *) echo "Unsupported system: $os" >&2; exit 1 ;;
esac

fail() { echo "$1" >&2; exit 1; }

if [ "$(id -u)" = 0 ] && [ -n "${SUDO_USER:-}" ] && [ "$SUDO_USER" != root ]; then
  fail 'Run this without sudo. It asks for your password only if it needs it.'
fi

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

clear_canvasfox() {
  [ -f "$1/omni.ja" ] || return 0
  use_sudo "$1"
  $SUDO rm -rf "$1/canvasfox" "$1/canvasfox.new" "$1/canvasfox.old" "$1/canvasfox.download" "$1/canvasfox.cfg" "$1/defaults/pref/canvasfox-autoconfig.js" "$1/browser/.purgecaches" \
    "$1/canvasea" "$1/canvasea.new" "$1/canvasea.cfg" "$1/defaults/pref/canvasea-autoconfig.js"
}

verify_release() {
  [ -n "$release_key" ] || return 0
  command -v openssl >/dev/null 2>&1 || fail 'Please install openssl first.'
  bad='The download is not signed by the Canvasfox release key.'
  { echo '-----BEGIN PUBLIC KEY-----'; printf '%s\n' "$release_key" | fold -w 64; echo '-----END PUBLIC KEY-----'; } > "$fetched/key.pem"
  openssl base64 -d -in "$1/release.sig" -out "$fetched/signature" 2>/dev/null &&
    openssl dgst -sha256 -verify "$fetched/key.pem" -signature "$fetched/signature" "$1/release.txt" >/dev/null 2>&1 || fail "$bad"
  while read -r hash path; do
    [ "$hash" = version ] || [ "$(checksum "$1/$path" 2>/dev/null)" = "$hash" ] || fail "$bad"
  done < "$1/release.txt"
  listed=$(sed -n 's/^[0-9a-f]\{64\}  //p' "$1/release.txt")
  (cd "$1" && find src loader ! -type d) | while IFS= read -r path; do
    printf '%s\n' "$listed" | grep -qxF -- "$path" || exit 1
  done || fail "$bad"
}

fetch_source() {
  [ -z "$source_dir" ] || return 0
  command -v curl >/dev/null 2>&1 || fail 'Please install curl first.'
  command -v unzip >/dev/null 2>&1 || fail 'Please install unzip first.'
  fetched=$(mktemp -d)
  trap 'rm -rf "$fetched"' EXIT
  zip=$archive
  if [ -z "$zip" ]; then
    echo 'Downloading the latest Canvasfox...'
    zip="$fetched/canvasfox.zip"
    curl -fsSL -o "$zip" "https://codeload.github.com/$repo/zip/refs/heads/main"
  fi
  unzip -q "$zip" -d "$fetched/out"
  for dir in "$fetched"/out/*/; do root=${dir%/}; done
  [ -f "$root/loader/canvasfox.cfg" ] || fail 'The download does not contain Canvasfox.'
  verify_release "$root"
  source_dir=$root
}

add_canvasfox() {
  fetch_source
  stage=$(mktemp -d)
  mkdir -p "$stage/defaults/pref"
  cp -R "$source_dir/src" "$stage/canvasfox"
  printf 'content canvasfox ./\n' > "$stage/canvasfox/chrome.manifest"
  cp "$source_dir/loader/canvasfox.cfg" "$stage/canvasfox.cfg"
  cp "$source_dir/loader/autoconfig.js" "$stage/defaults/pref/canvasfox-autoconfig.js"
  clear_canvasfox "$1"
  use_sudo "$1"
  $SUDO cp -R "$stage/canvasfox" "$stage/canvasfox.cfg" "$1/"
  $SUDO mkdir -p "$1/defaults/pref"
  $SUDO cp "$stage/defaults/pref/canvasfox-autoconfig.js" "$1/defaults/pref/"
  $SUDO chmod -R a+rX "$1/canvasfox" "$1/canvasfox.cfg" "$1/defaults/pref/canvasfox-autoconfig.js"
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
  while pgrep -f "$copy/" >/dev/null 2>&1 || pgrep -f "$old/firefox" >/dev/null 2>&1; do
    choose 'Canvasfox is still running.' 'I closed it, continue' 'Close it for me'
    if [ "$reply" = 2 ]; then
      pkill -f "$copy/" || true
      pkill -f "$old/firefox" || true
      sleep 1
    fi
  done
}

claim_files() {
  for path in "$dest" "$old" "$launcher" "$HOME/.mozilla" "${XDG_CONFIG_HOME:-$HOME/.config}/mozilla"; do
    [ -e "$path" ] && [ -n "$(find "$path" ! -user "$(id -u)" 2>/dev/null | head -n 1)" ] || continue
    choose "$path belongs to another user, so Firefox cannot open it." 'Fix it (asks for your password)' 'Cancel'
    [ "$reply" = 1 ] || exit 1
    sudo chown -R "$(id -u):$(id -g)" "$path"
  done
}

move_old_install() {
  [ -d "$old" ] || return 0
  mkdir -p "$dest"
  for name in Profile Profile-esr channel applied.txt firefox Firefox.app; do
    if [ -e "$old/$name" ] && [ ! -e "$dest/$name" ]; then mv "$old/$name" "$dest/$name"; fi
  done
  rm -rf "$old_launcher" "$old/icon.svg"
  rmdir "$old" 2>/dev/null || true
}

checksum() {
  if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1"; else shasum -a 256 "$1"; fi | awk '{ print $1 }'
}

download() {
  command -v curl >/dev/null 2>&1 || fail 'Please install curl first.'
  if [ "$os" = Darwin ]; then
    target=osx
  else
    case $(uname -m) in
      x86_64) target=linux64 ;;
      aarch64 | arm64) target=linux64-aarch64 ;;
      *) fail "Unsupported processor: $(uname -m)" ;;
    esac
  fi
  source=$(curl -fsSIL -o /dev/null -w '%{url_effective}' "https://download.mozilla.org/?product=firefox-latest-ssl&os=$target&lang=en-US")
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
  echo latest > "$dest/channel"
  rm -rf "$tmp"
}

write_launcher() {
  profile="$dest/Profile"
  if [ "$os" = Darwin ]; then
    mkdir -p "$launcher/Contents/MacOS"
    printf '#!/bin/sh\nexec open -n "%s" --args --profile "%s"\n' "$copy" "$profile" > "$launcher/Contents/MacOS/canvasfox"
    chmod +x "$launcher/Contents/MacOS/canvasfox"
    cat > "$launcher/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>canvasfox</string>
<key>CFBundleIdentifier</key><string>io.github.senecovian.canvasfox</string>
<key>CFBundleName</key><string>Canvasfox</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>LSUIElement</key><true/>
</dict></plist>
PLIST
    echo "Done. Open Canvasfox from $launcher."
  else
    mkdir -p "$(dirname "$launcher")"
    cp "$source_dir/src/icon.svg" "$dest/icon.svg"
    cat > "$launcher" <<ENTRY
[Desktop Entry]
Type=Application
Name=Canvasfox
Exec="$copy/firefox" --profile "$profile" --class Canvasfox %u
Icon=$dest/icon.svg
StartupWMClass=Canvasfox
Categories=Network;WebBrowser;
ENTRY
    echo "Done. Open Canvasfox from your app menu, or run: \"$copy/firefox\" --profile \"$profile\""
  fi
}

install_copy() {
  claim_files
  assert_closed
  fetch_source
  move_old_install
  if [ ! -f "$home/omni.ja" ] || [ "$(cat "$dest/channel" 2>/dev/null || true)" != latest ]; then download; fi
  if [ -d "$dest/Profile-esr" ] && [ ! -d "$dest/Profile" ]; then mv "$dest/Profile-esr" "$dest/Profile"; fi
  add_canvasfox "$home"
  mkdir -p "$dest/Profile"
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
  if grep -ls 'general\.config\.filename' "$dir"/defaults/pref/*.js 2>/dev/null | grep -Eqv '(canvasfox|canvasea)-autoconfig\.js$'; then
    fail 'That Firefox already loads another startup configuration. Use the separate copy.'
  fi
  add_canvasfox "$dir"
  mkdir -p "$dest"
  grep -qxF "$dir" "$dest/applied.txt" 2>/dev/null || printf '%s\n' "$dir" >> "$dest/applied.txt"
  echo "Done. Restart Firefox. Canvasfox was added to $dir."
}

remove_all() {
  claim_files
  assert_closed
  move_old_install
  { cat "$dest/applied.txt" 2>/dev/null || true; printf '%s\n' "$firefox_dir"; find_firefox; echo; } | sort -u > "${TMPDIR:-/tmp}/canvasfox-targets.$$"
  while IFS= read -r dir <&3; do
    if [ -n "$dir" ] && { [ -f "$dir/canvasfox.cfg" ] || [ -f "$dir/canvasea.cfg" ]; }; then
      clear_canvasfox "$dir"
      echo "Removed from $dir. Restart Firefox."
    fi
  done 3< "${TMPDIR:-/tmp}/canvasfox-targets.$$"
  rm -f "${TMPDIR:-/tmp}/canvasfox-targets.$$"
  assert_closed
  rm -rf "$copy" "$launcher" "$dest/channel" "$dest/applied.txt" "$dest/icon.svg"
  if [ -d "$dest/Profile" ] || [ -d "$dest/Profile-esr" ]; then
    choose 'Your Canvasfox bookmarks, history and passwords:' 'Keep them' 'Delete them'
    if [ "$reply" = 2 ]; then rm -rf "$dest/Profile" "$dest/Profile-esr"; fi
  fi
  rmdir "$dest" 2>/dev/null || true
  echo 'Canvasfox removed.'
}

version_of() {
  for name in canvasfox canvasea; do
    if [ -f "$1/$name/version.txt" ]; then head -n 1 "$1/$name/version.txt"; return; fi
  done
  echo 'an early version'
}

newest_version() {
  if [ -n "$source_dir$archive" ]; then
    fetch_source >&2
    found=$(head -n 1 "$source_dir/src/version.txt")
  else
    found=$(curl -fsSL "https://raw.githubusercontent.com/$repo/main/src/version.txt" 2>/dev/null | head -n 1 || true)
  fi
  case $found in '' | *[!0-9.]*) newest= ;; *) newest=$found ;; esac
}

find_installed() {
  copy_root=
  old_home="$old/firefox"
  if [ "$os" = Darwin ]; then old_home="$old/Firefox.app/Contents/Resources"; fi
  if [ -f "$home/omni.ja" ]; then
    copy_root=$dest copy_version=$(version_of "$home")
  elif [ -f "$old_home/omni.ja" ]; then
    copy_root=$old copy_version=$(version_of "$old_home")
  fi
  if [ -n "$copy_root" ] && [ "$(cat "$copy_root/channel" 2>/dev/null || true)" = esr ]; then copy_version="$copy_version on ESR"; fi
  added_to=$({ cat "$dest/applied.txt" "$old/applied.txt" 2>/dev/null || true; printf '%s\n' "$firefox_dir"; find_firefox; echo; } | sort -u | while IFS= read -r dir; do
    if [ -n "$dir" ] && { [ -f "$dir/canvasfox.cfg" ] || [ -f "$dir/canvasea.cfg" ]; }; then printf '%s\n' "$dir"; fi
  done)
  [ -n "$copy_root$added_to" ]
}

is_current() {
  [ "$1" = "$newest" ] && return 0
  printf '%s %s\n' "$1" "$newest" | awk '
    NF != 2 || /[^0-9. ]/ { exit 1 }
    { split($1, a, "."); split($2, b, "."); for (i = 1; i <= 4; i++) if (a[i] + 0 != b[i] + 0) exit !(a[i] + 0 > b[i] + 0) }' || return 1
  nightly=yes
}

show_installed() {
  current=yes
  nightly=
  printf '\nFound Canvasfox on this computer:\n'
  if [ -n "$copy_root" ]; then
    echo "  $copy_version (separate copy)"
    is_current "$copy_version" || current=
  fi
  while IFS= read -r dir <&3; do
    [ -n "$dir" ] || continue
    echo "  $(version_of "$dir") (added to $dir)"
    is_current "$(version_of "$dir")" || current=
  done 3<<LIST
$added_to
LIST
  if [ -n "$newest" ]; then echo "Newest version: $newest"; else echo 'Could not check for the newest version.'; fi
}

update_installed() {
  if [ -n "$copy_root" ]; then
    install_copy
  fi
  while IFS= read -r target <&4; do
    [ -n "$target" ] || continue
    firefox_dir=$target
    add_to_existing
  done 4<<LIST
$added_to
LIST
}

mode=${1:-}
firefox_dir=
case $mode in
  '' | update | check)
    if find_installed; then
      newest_version
      show_installed
      if [ -z "$mode" ]; then
        first='Update it'
        if [ -n "$newest" ]; then first="Update to $newest (recommended)"; fi
        if [ -n "$current" ]; then first='Reinstall it (already up to date)'; fi
        if [ -n "$current$nightly" ] && [ "$current" = "$nightly" ]; then first="Go back to the older Stable version $newest"; fi
        choose 'What do you want to do?' "$first" 'Something else (install or remove)' 'Close'
        case $reply in 1) mode=update ;; 3) exit 0 ;; esac
      fi
    elif [ -n "$mode" ]; then
      fail 'Canvasfox is not installed yet.'
    fi
    ;;
esac
case $mode in
  update | check) ;;
  new) ;;
  existing | remove) firefox_dir=${2:-} ;;
  '')
    choose 'Canvasfox' 'Install a separate copy of Firefox with Canvasfox (recommended)' 'Add Canvasfox to the Firefox you already have' 'Remove Canvasfox'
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
  *) fail 'Usage: [new | existing [firefox-folder] | remove [firefox-folder] | update | check]' ;;
esac
case $mode in
  new) install_copy ;;
  existing) add_to_existing ;;
  remove) remove_all ;;
  update) update_installed ;;
esac
