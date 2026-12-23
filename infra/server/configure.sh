#!/usr/bin/env bash
# Asks for the settings and writes .env and api.env here on the server. The secrets never leave it.
# Run it again to change something: Enter keeps what is already saved.
#   bash ark100k/infra/server/configure.sh
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
touch .env api.env
chmod 600 .env api.env

saved() { sed -n "s/^$2=//p" "$1" | tail -1 | sed "s/^'\(.*\)'\$/\1/"; }
save() { # file name value
  case "$3" in *"'"*) echo "A value can't contain a ' character." >&2; exit 1 ;; esac
  { grep -v "^$2=" "$1" || true; printf "%s='%s'\n" "$2" "$3"; } > "$1.new"
  mv "$1.new" "$1"
}
# ask <file> <name> <question> <what it must look like> [default]      (names in SECRET are typed unseen)
SECRET=" CLOUDFLARE_TUNNEL_TOKEN R2_SECRET_ACCESS_KEY SMTP_PASS TURNSTILE_SECRET "
ask() {
  local old answer hint
  old="$(saved "$1" "$2")"
  old="${old:-${5:-}}"
  while :; do
    if [[ "$SECRET" == *" $2 "* ]]; then
      hint="${old:+ [saved]}"
      read -rsp "$3$hint: " answer && echo
    else
      hint="${old:+ [$old]}"
      read -rp "$3$hint: " answer
    fi
    answer="$(printf '%s' "${answer:-$old}" | tr -d '\r' | sed 's/^[[:space:]]*//; s/[[:space:]]*$//')"
    # Cloudflare shows the token inside a longer command. Pasting all of it is fine.
    if [ "$2" = CLOUDFLARE_TUNNEL_TOKEN ]; then answer="$(printf '%s' "$answer" | grep -o 'eyJ[A-Za-z0-9_=-]*' | tail -1 || true)"; fi
    [[ "$answer" =~ $4 ]] && break
    echo "  That doesn't look right. Try again." >&2
  done
  save "$1" "$2" "$answer"
  REPLY="$answer"
}
make() { [ -n "$(saved api.env "$1")" ] || save api.env "$1" "$2"; }

HOSTNAME_RE='^[a-z0-9-]+(\.[a-z0-9-]+)+$'
host_of() { sed 's#^https\{0,1\}://##; s#/.*$##' | tr -d '[:space:]' | tr 'A-Z' 'a-z'; }
# Leftovers from pasting must not answer the first question.
if [ -t 0 ]; then while read -r -t 0.3 _; do :; done; fi
echo "Press Enter to keep a value in [brackets]. Keys stay invisible while you paste them."
echo
read -rp "Do you have your own domain on Cloudflare? (y/N): " own
origin="$(saved api.env WEB_ORIGINS | host_of)"
if [[ "$own" =~ ^[Yy] ]]; then
  old="$(saved .env DOMAIN)"
  while :; do read -rp "Your domain, like example.com${old:+ [$old]}: " domain; domain="$(printf '%s' "${domain:-$old}" | host_of)"; [[ "$domain" =~ $HOSTNAME_RE ]] && break; done
  save .env DOMAIN "$domain"
  case "$origin" in *".$domain") site="$origin" ;; *) site="ark.$domain" ;; esac
  api="api.$domain"
  sender="ARK-100K <no-reply@mail.$domain>"
else
  domain=''
  old="$(saved .env SERVER_IP)"
  old="${old:-$(curl -4 -fsS -m 5 https://checkip.amazonaws.com 2>/dev/null || true)}"
  while :; do read -rp "This server's static IP${old:+ [$old]}: " ip; ip="$(printf '%s' "${ip:-$old}" | tr -d '[:space:]')"; [[ "$ip" =~ ^([0-9]{1,3}\.){3}[0-9]{1,3}$ ]] && break; done
  save .env SERVER_IP "$ip"
  site="$origin"
  # sslip.io is a free service that turns an IP into a name, which an HTTPS certificate needs.
  api="${ip//./-}.sslip.io"
  sender=''
fi
while :; do read -rp "Website address, like project-kyro.vercel.app${site:+ [$site]}: " answer; answer="$(printf '%s' "${answer:-$site}" | host_of)"; [[ "$answer" =~ $HOSTNAME_RE ]] && break; done
save api.env WEB_ORIGINS "https://$answer"
save api.env JWT_ISSUER "https://$api"
save api.env COOKIE_SECURE true
save .env API_HOST "$api"

if [ -n "$domain" ]; then
  parts=tunnel
  save .env TRUST_CF true
  save api.env PROXY_SECRET ''
  echo; echo "Cloudflare tunnel"
  ask .env CLOUDFLARE_TUNNEL_TOKEN "Tunnel token" '^eyJ.{40,}$'
else
  parts=direct
  save .env TRUST_CF false
  make PROXY_SECRET "$(openssl rand -hex 32)"
fi

echo; echo "Backups to Cloudflare R2"
read -rp "Do you have the R2 keys? Without them there is no backup (y/N): " backup
if [[ "$backup" =~ ^[Yy] ]]; then
  parts="$parts,backup"
  ask .env R2_ENDPOINT "R2 endpoint, like https://<account id>.r2.cloudflarestorage.com" '^https://[0-9a-f]{32}(\.[a-z]+)?\.r2\.cloudflarestorage\.com$'
  ask .env R2_BUCKET "R2 bucket" '^[a-z0-9-]{3,63}$' ark100k-backups
  ask .env R2_ACCESS_KEY_ID "R2 access key id" '^[0-9A-Za-z]{16,}$'
  ask .env R2_SECRET_ACCESS_KEY "R2 secret access key" '^[0-9A-Za-z/+=]{32,}$'
fi
save .env COMPOSE_PROFILES "$parts"

echo; echo "Bot check"
ask api.env TURNSTILE_SECRET "Turnstile secret key (or off)" '^(off|[0-9A-Za-z_-]{20,})$'

echo; echo "Email"
ask api.env SMTP_HOST "Mail server" "$HOSTNAME_RE" smtp-relay.brevo.com
save api.env SMTP_PORT 587
ask api.env SMTP_USER "SMTP login" '^[^[:space:]]+$'
ask api.env SMTP_PASS "SMTP key" '^[^[:space:]]{8,}$'
ask api.env MAIL_FROM "Codes are sent from" '^(ARK-100K <[^@ <>]+@[^@ <>]+\.[^@ <>]+>|[^@ <>]+@[^@ <>]+\.[^@ <>]+)$' "$sender"
ask api.env MAIL_DAILY_LIMIT "Emails allowed per day (0 = no limit)" '^[0-9]+$' 300
save api.env HIBP_CHECK true
save api.env EMAIL_DOMAIN_CHECK true

# Made once, here. A second run keeps them.
b64url() { base64 -w0 | tr '+/' '-_' | tr -d '='; }
key="$(openssl genpkey -algorithm ed25519)"
make JWT_PRIVATE_JWK "$(printf '{"crv":"Ed25519","d":"%s","x":"%s","kty":"OKP","kid":"%s","alg":"EdDSA"}' \
  "$(openssl pkey -outform DER <<< "$key" | tail -c 32 | b64url)" \
  "$(openssl pkey -pubout -outform DER <<< "$key" | tail -c 32 | b64url)" \
  "$(cat /proc/sys/kernel/random/uuid)")"
make OTP_PEPPER "$(openssl rand -base64 32)"
make EMAIL_ENC_KEY "$(openssl rand -base64 32)"
make EMAIL_HMAC_KEY "$(openssl rand -base64 32)"

echo
echo "Saved. Copy these two lines into your password manager now. If this server is ever lost,"
echo "the backup is useless without them. Don't send them to anyone."
echo
grep -E '^EMAIL_(ENC|HMAC)_KEY=' api.env
if [ -z "$domain" ]; then
  echo
  echo "Vercel needs these two (Settings > Environment Variables):"
  echo
  echo "API_ORIGIN=https://$api"
  echo "PROXY_SECRET=$(saved api.env PROXY_SECRET)"
fi
