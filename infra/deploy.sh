#!/usr/bin/env bash
# Run by .github/workflows/deploy.yml: copies this folder's stack to the server and releases an image there.
set -euo pipefail
cd "$(dirname "$0")"

missing=0
for name in SSH_HOST SSH_USER SSH_KEY SSH_KNOWN_HOSTS IMAGE GHCR_USER GHCR_TOKEN; do
  [ -n "${!name:-}" ] || { echo "$name is empty. Add it on GitHub: Settings > Secrets and variables > Actions." >&2; missing=1; }
done
[ "$missing" = 0 ] || exit 1

dir="$(mktemp -d)"
trap 'rm -rf "$dir"' EXIT
# Copying from a terminal window often loses or adds line breaks and spaces, which breaks a key: put them back.
body="$(printf '%s' "$SSH_KEY" | tr -d '[:space:]' | sed 's/-----[A-Z]*-----//g')"
{ echo '-----BEGIN OPENSSH PRIVATE KEY-----'; printf '%s' "$body" | fold -w 70; echo; echo '-----END OPENSSH PRIVATE KEY-----'; } > "$dir/key"
printf '%s\n' "$SSH_KNOWN_HOSTS" | tr -d '\r' > "$dir/known_hosts"
chmod 600 "$dir/key"
ssh-keygen -y -P '' -f "$dir/key" > /dev/null 2>&1 || {
  echo "SSH_KEY is incomplete. Run github-secrets.sh on the server again and paste the whole new key into the GitHub secret." >&2
  exit 1
}
# Only talks to the server whose fingerprint is saved on GitHub.
server() {
  ssh -i "$dir/key" -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile="$dir/known_hosts" \
    -o ConnectTimeout=20 -o ServerAliveInterval=15 ${SSH_PORT:+-p "$SSH_PORT"} "$SSH_USER@$SSH_HOST" "$@"
}

tar -cf - docker-compose.prod.yml caddy litestream server | server 'mkdir -p ark100k/infra && tar -xf - -C ark100k/infra'
printf '%s' "$GHCR_TOKEN" | server "GHCR_USER=$(printf %q "$GHCR_USER") bash ark100k/infra/server/release.sh $(printf %q "$IMAGE")"
