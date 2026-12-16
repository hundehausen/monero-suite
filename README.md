<p align="center">
  <img src="public/monero-suite-logo-small.png" alt="Monero Suite logo" width="180">
</p>

<h1 align="center">Monero Suite</h1>

<p align="center">
  Run your own Monero infrastructure in minutes.<br>
  Pick services, configure them, and get a self-contained install script. No YAML editing, no guesswork.<br>
  Everything runs in Docker or Podman, so you can deploy anywhere.
</p>

<p align="center">
  <a href="https://monerosuite.org"><strong>monerosuite.org</strong></a>
</p>

---

## Why Monero Suite?

Running a Monero node should be accessible to everyone, not just sysadmins. Monero Suite gives you a web UI to configure a full Monero stack (node, mining, monitoring, Tor, reverse proxy) and generates a single `docker-compose.yml` you can deploy anywhere.

**You see everything before it runs.** The full install script is shown in the browser before you execute anything, and there is no telemetry. 

## Services

| Service | Description |
| ------- | ----------- |
| [monerod](https://getmonero.org) | The Monero daemon: syncs and validates the blockchain |
| [Monero Prism](https://github.com/hundehausen/monero-prism) | Block explorer and read-only JSON API backed by your own node on port 8082 |
| [Cuprate](https://github.com/cuprate/cuprate) | Alternative Monero node written in Rust (experimental) |
| [FCMP++ Stressnet](https://github.com/hundehausen/monero-fcmp-docker) | monerod for the FCMP++ & Carrot beta stressnet (experimental, testnet only) |
| [monero-wallet-rpc](https://web.getmonero.org/resources/developer-guides/wallet-rpc.html) | Control a Monero wallet programmatically |
| [monero-lws](https://github.com/vtnerd/monero-lws) | Light wallet server: scan view keys for Cake/Skylight/MyMonero-compatible wallets |
| [MoneroPay](https://github.com/moneropay/moneropay) | HTTP payment API on top of wallet-rpc (hot wallet, SQLite) |
| [P2Pool](https://github.com/SChernykh/p2pool) | Decentralized mining pool (nano, mini, and full sidechains) |
| [XMRig](https://xmrig.com/) | High-performance CPU miner, connected to your P2Pool node |
| [Monitoring](https://github.com/lalanza808/docker-monero-node) | Grafana + Prometheus dashboard with node stats and peer map |
| [Tor](https://github.com/hundehausen/tor-hidden-service-docker) | Proxy for anonymous transactions and hidden services for private access |
| [Traefik](https://traefik.io) | Reverse proxy: expose services via your own domain with TLS |
| [Portainer](https://github.com/portainer/portainer) | Web-based container management UI |
| [Watchtower](https://github.com/nicholas-fedor/watchtower) | Automatically updates running containers |

## Quick Start

Supported distros: Debian/Ubuntu and derivatives (Mint, Pop!_OS, Raspberry Pi OS), Fedora, CentOS Stream, Rocky Linux, AlmaLinux, RHEL.

1. Go to [monerosuite.org](https://monerosuite.org)
2. Select and configure the services you want, and choose **Container runtime: Docker** (default) or **Podman**
3. Keep **Install script** selected and click **Review & install** to review the script
4. Click **Generate Install Command** and run the command on your server, or download `install.sh` and run `bash install.sh` locally on the server

The command is `curl … | bash`. If you are not root, sudo may prompt on the terminal; that is expected. The script installs the selected runtime if needed (Docker from get.docker.com, or Podman and podman-compose from your distribution packages with the rootful `podman.socket` enabled), applies your firewall preferences, and starts all selected services. Generated configs are deleted from our servers within 24 hours.

## Manual Installation

If you prefer to handle the container runtime yourself:

1. Go to [monerosuite.org](https://monerosuite.org) and configure your services
2. Select **Manual** and click **Get manual files**
3. Click **Download ZIP** and extract it on your server. It includes `docker-compose.yml`, `setup.sh` and `.env`.
4. In that folder, run the commands in the **Bash** tab or download `setup.sh` and run `bash setup.sh`. The commands include service-specific setup and start your stack with:

```bash
docker compose up -d
# or, when using Podman:
podman compose up -d
```

Check container status:

```bash
docker compose ps
# or: podman compose ps
```

Find your Tor hidden service addresses:

```bash
docker compose logs tor
# or: podman compose logs tor
```

If you regenerate an existing deployment with the renamed hidden services, follow
[Keep existing Tor onion addresses](docs/tor-hidden-service-names.md) before restarting Tor.

Requirements: [Docker](https://docs.docker.com/install/) with [Docker Compose](https://docs.docker.com/compose/install/), or [Podman](https://podman.io/docs/installation) with `podman-compose` (or Docker Compose as the Podman Compose provider).

### Podman notes

The generated files work with both runtimes. The installer targets rootful Podman through sudo, matching the privilege model it already uses for Docker.

- The install script installs `podman` and `podman-compose`, runs `systemctl enable --now podman.socket`, and uses `/run/podman/podman.sock` for rootful Podman. It runs all compose commands through `sudo podman compose`.
- All images are fully qualified (`docker.io/…`, `ghcr.io/…`, `registry.gitlab.com/…`) so Podman never needs to prompt for an unqualified registry short name.
- The generated `.env` contains `MONERO_SUITE_CONTAINER_SOCKET`, which Compose interpolates into the socket mount used by Traefik, Watchtower, and Portainer. Change it if your socket lives elsewhere (for example a rootless `$XDG_RUNTIME_DIR/podman/podman.sock` for a manual rootless setup). The installer itself only supports rootful Podman.
- Traefik, Watchtower, and Portainer talk to Podman through its Docker-compatible API socket. Portainer runs privileged under Podman as required by its upstream Podman deployment instructions. Watchtower receives Podman compatibility settings for memory swappiness and CPU-copy handling; on Podman versions before 5.8, Watchtower can still drop static IPv4 addresses it does not see through that API, so prefer Podman 5.8+ when using Watchtower with Tor static IPs.
- Traefik filters containers with the explicit `org.monerosuite.project` label added to every generated service, so it works regardless of which Compose provider created the containers.

## Security

Monero Suite is designed with the assumption that you should never blindly trust remote code, even ours.

### Transparency by design

- **Full script preview.** The entire install script is rendered in the browser before you run anything. Every shell command, every container image, every config line is visible and reviewable.
- **Self-contained scripts.** Generated install scripts embed `docker-compose.yml` and `.env` as inline heredocs and never call back to Monero Suite. They still need the internet to install the selected container runtime, pull images, and download extra config files for some services.
- **Temporary storage only.** Uploaded configs are stored in Vercel Blob and automatically deleted within 24 hours by an authenticated cron job. Config IDs are random and non-sequential.
- **Open source.** The entire codebase is public. You can audit every line, build it yourself, or fork it.

### Server-side hardening

All user-generated content is validated server-side before upload:

- **Server-side bash generation.** Bash setup commands (package installs, config file downloads) are never accepted from the client, and all bash content is generated server-side from hardcoded constants. This eliminates command injection as an attack vector.
- **Firewall port validation.** Strict regex enforcement (`port/protocol` format only).
- **Fetch safety.** Script retrieval enforces a 10-second timeout and 1 MB size limit with abort handling.

### Install script safety

The generated bash script includes several runtime protections:

- **Privilege checks.** Verifies root or sudo access before modifying the system. Passworded sudo is prompted on the terminal (`/dev/tty`) so `curl | bash` does not consume the rest of the script as the password.
- **OS detection.** Identifies the distro and exits cleanly on unsupported systems
- **Network mode validation.** Warns if you're running an exposed (Traefik) config on a NAT network or vice versa
- **Host firewall setup.** Auto enables setup on a VPS and skips it on a local network. Choose Enable setup or Skip setup to override it. Skipping leaves existing rules intact. The installer uses ufw or running firewalld and skips setup if it cannot confirm the SSH port. It allows detected SSH ports and adds rules for selected public services. A private node adds no Monero ports. Container port publishing is independent of this setting.

### What we recommend

- **Always review the script before running it.** Use the preview button. Read the output. If something looks wrong, don't run it.
- **Use the manual installation method** if you're uncomfortable with `curl | bash`. Download the `docker-compose.yml` and inspect it at your own pace.
- **Run on a dedicated VPS or homelab machine**, not on a system with sensitive data.
- **Keep your system updated.** Monero Suite generates the initial config, but ongoing security (OS patches, container runtime updates) is your responsibility. You can use the included Watchtower service to help with this.

## Risks and Disclaimer

**This software is provided as-is, without warranty of any kind.** By using Monero Suite, you acknowledge:

- **You are responsible for your own infrastructure.** Monero Suite generates configuration files. It does not manage, monitor, or maintain your deployment after installation.
- **Running a Monero node may have legal implications** depending on your jurisdiction. Research your local regulations.
- **The `curl | bash` install method executes remote code as root.** While we implement safeguards (script preview, server-side bash generation, temporary storage), this inherently requires trust. If this concerns you, use the manual installation method instead.
- **Container images are pulled from third-party registries** (Docker Hub, GitHub Container Registry, GitLab). Monero Suite does not build or host these images. You are trusting the upstream maintainers of each service.
- **This project is in active development.** Bugs may exist. Configurations may change between versions.

This project is not affiliated with, endorsed by, or sponsored by the Monero Project.

## Contributing

Contributions are welcome. Open an issue or submit a pull request. Run `pnpm lint` and `pnpm test` first.
