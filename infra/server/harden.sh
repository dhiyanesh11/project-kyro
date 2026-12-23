#!/usr/bin/env bash
# One-time hardening for a fresh Ubuntu 22.04/24.04 VM (Oracle Always Free, Hetzner, etc).
# Run as a sudo user:  sudo bash harden.sh <your-ssh-public-ip-or-any>
# Read every step before running it.
set -euo pipefail

ADMIN_IP="${1:-any}"

echo "== System updates + automatic security patches"
apt-get update && apt-get -y upgrade
apt-get -y install unattended-upgrades fail2ban ufw ca-certificates curl gnupg
dpkg-reconfigure -f noninteractive unattended-upgrades

echo "== SSH: keys only, no root login"
install -d -m 0755 /etc/ssh/sshd_config.d
cat > /etc/ssh/sshd_config.d/99-ark.conf <<'EOF'
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin no
MaxAuthTries 3
X11Forwarding no
EOF
systemctl reload ssh || systemctl reload sshd

echo "== Firewall: deny all inbound except SSH (Cloudflare Tunnel needs no inbound ports)"
ufw default deny incoming
ufw default allow outgoing
if [ "$ADMIN_IP" = "any" ]; then ufw allow OpenSSH; else ufw allow from "$ADMIN_IP" to any port 22 proto tcp; fi
ufw --force enable
# Oracle images ship extra iptables rules; also close ports in the VCN Security List (console).

echo "== fail2ban for SSH"
cat > /etc/fail2ban/jail.d/sshd.local <<'EOF'
[sshd]
enabled = true
maxretry = 5
bantime = 1h
EOF
systemctl enable --now fail2ban

echo "== Docker Engine from Docker's official apt repository"
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" > /etc/apt/sources.list.d/docker.list
apt-get update && apt-get -y install docker-ce docker-ce-cli containerd.io docker-compose-plugin
usermod -aG docker "${SUDO_USER:-$USER}"

echo "== Kernel/network hardening"
cat > /etc/sysctl.d/99-ark.conf <<'EOF'
net.ipv4.tcp_syncookies = 1
net.ipv4.conf.all.rp_filter = 1
net.ipv4.conf.all.accept_redirects = 0
net.ipv6.conf.all.accept_redirects = 0
net.ipv4.conf.all.send_redirects = 0
kernel.kptr_restrict = 2
EOF
sysctl --system >/dev/null

echo "Done. Log out and back in so the docker group applies."
