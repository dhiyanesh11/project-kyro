#!/usr/bin/env bash
# Makes a key that lets GitHub deploy to this server, and prints the four secrets to paste there.
# Run it again to replace the key: the old one stops working.
#   bash ark100k/infra/server/github-secrets.sh <the server's static IP>
set -euo pipefail
host="${1:?give the static IP of this server}"
dir="$(mktemp -d)"
trap 'rm -rf "$dir"' EXIT

ssh-keygen -q -t ed25519 -N '' -C ark100k-github -f "$dir/key"
install -d -m 700 ~/.ssh
touch ~/.ssh/authorized_keys
{ grep -v ' ark100k-github$' ~/.ssh/authorized_keys || true; echo "restrict $(cat "$dir/key.pub")"; } > "$dir/keys"
install -m 600 "$dir/keys" ~/.ssh/authorized_keys

echo "On GitHub: Settings > Secrets and variables > Actions > New repository secret. Add these four."
echo "The key is shown only once. Clear this window afterwards."
printf '\n--- SSH_HOST\n%s\n\n--- SSH_USER\n%s\n\n--- SSH_KNOWN_HOSTS\n%s %s\n\n--- SSH_KEY (with the BEGIN and END lines)\n%s\n' \
  "$host" "$(id -un)" "$host" "$(cut -d' ' -f1,2 /etc/ssh/ssh_host_ed25519_key.pub)" "$(cat "$dir/key")"
