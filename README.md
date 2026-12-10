# @skriptfabrik/docker-images

[![CI](https://github.com/skriptfabrik/docker-images/actions/workflows/ci.yml/badge.svg)](https://github.com/skriptfabrik/docker-images/actions/workflows/ci.yml)

> Customized Docker Images

## Usage

This is a mono repository with many different customized Docker images.
Please take a closer look at the detailed instructions for the individual image:

- [Arcane](docker/arcane/README.md)
- [Atlantis](docker/atlantis/README.md)
- [Docker Ubuntu Ansible](docker/docker-ubuntu-ansible/README.md)
- [Hoppscotch](docker/hoppscotch/README.md)
- [Infisical](docker/infisical/README.md)
- [Kaneo](docker/kaneo/README.md)
- [MCP Auth Proxy](docker/mcp-auth-proxy/README.md)
- [MCP Grafana](docker/mcp-grafana/README.md)
- [n8n](docker/n8n/README.md)
- [n8n-runners](docker/n8n-runners/README.md)
- [n8n Sandbox Service](docker/n8n-sandbox-service/README.md)
- [Nagios](docker/nagios/README.md)
- [Open WebUI](docker/open-webui/README.md)
- [Outline](docker/outline/README.md)
- [Plane](docker/plane/README.md)
- [Pocket ID](docker/pocket-id/README.md)
- [RabbitMQ](docker/rabbitmq/README.md)
- [Renovate CE](docker/renovate-ce/README.md)
- [SearXNG](docker/searxng/README.md)
- [Semaphore](docker/semaphore/README.md)
- [Semaphore MCP](docker/semaphore-mcp/README.md)
- [Traefik](docker/traefik/README.md)

## Repository structure

```
.
├── .devcontainer/   Dev Container configuration for this repository
├── .github/         GitHub Actions workflows, CODEOWNERS, Renovate config
├── .mise/           Commit message rules (commits.json)
├── docker/          One directory per Docker image, each a self-contained build context
│   ├── arcane/
│   ├── atlantis/
│   ├── docker-ubuntu-ansible/
│   ├── hoppscotch/
│   ├── infisical/
│   ├── kaneo/
│   ├── mcp-auth-proxy/
│   ├── mcp-grafana/
│   ├── n8n/
│   ├── n8n-runners/
│   ├── n8n-sandbox-service/
│   ├── nagios/
│   ├── open-webui/
│   ├── outline/
│   ├── plane/
│   ├── pocket-id/
│   ├── rabbitmq/
│   ├── renovate-ce/
│   ├── searxng/
│   ├── semaphore/
│   ├── semaphore-mcp/
│   ├── traefik/
├── dprint.json      Formatting rules (dprint)
└── mise.toml        Tool versions and tasks (managed via mise)
```

Each subdirectory under `docker/` is an independent Docker build context containing at
least a `Dockerfile`, a `README.md` describing the image, and a `metadata.json` that
defines the images built from it. New images are added by creating a new directory here.

## Getting started

This repository uses [mise](https://mise.jdx.dev/) to manage tool versions (dprint, gh, hadolint,
jq) and [devcontainers](https://containers.dev/) for a ready-to-use development environment.

### Using the Dev Container

Open the repository in VS Code and reopen it in the Dev Container
(`Dev Containers: Reopen in Container`). This automatically installs mise, the pinned
tool versions via the `postCreateCommand` hook.

### Manual setup

```sh
mise install
```

This installs all tools at the pinned versions as standalone binaries, no Node.js required.

## Development workflow

### Commit messages

Commit messages must follow the [Conventional Commits](https://www.conventionalcommits.org/)
specification with the types of
[`@commitlint/config-conventional`](https://github.com/conventional-changelog/commitlint/tree/master/%40commitlint/config-conventional),
start the subject lowercase, keep the header and body lines within 100 characters and reference an
issue (e.g. `(#123)`). The `check:commits` task checks this on every pull request; merge commits,
commits by bots, `fixup!`/`squash!`/`amend!` and revert/reapply commits are skipped, as in
commitlint. The task is loaded from
[skriptfabrik/shared-mise-tasks](https://github.com/skriptfabrik/shared-mise-tasks) (see there for
the rules and options) and configured in [.mise/commits.json](.mise/commits.json).

```sh
mise run check:commits                   # defaults to origin/main..HEAD
mise run check:commits <base>..<head>
```

### Formatting

Repository files (`*.json`, `*.md`, `*.toml`, `*.yml`) are formatted with
[dprint](https://dprint.dev/), see [dprint.json](dprint.json).

```sh
mise run format        # dprint fmt
mise run check:format  # dprint check
mise run check         # check:format and the commit message checks above
```

### Adding or changing a Docker image

1. Create or edit the relevant directory under `docker/<image>/`.
2. Add/update an entry under `images` in `docker/<image>/metadata.json` for each image
   built from the context:

   ```json
   {
     "images": [
       {
         "name": "n8n",
         "file": "Dockerfile",
         "base": "n8nio/n8n",
         "description": "Customized n8n image based on n8nio/n8n"
       }
     ]
   }
   ```

   - `name` – package name below `ghcr.io/skriptfabrik/docker-images/`
   - `file` – Dockerfile within the context
   - `base` – upstream image in the `FROM` line, its tag becomes the image version
   - `description` – shown on the package page in the GitHub Container Registry

3. Add/update a `README.md` in that directory describing the image, its build args,
   and usage.
4. Open a pull request. CI only builds the Docker image(s) whose context changed
   (see [Continuous Integration](#continuous-integration) below).

## Continuous Integration

CI runs via [.github/workflows/ci.yml](.github/workflows/ci.yml) on pull requests and on
pushes to `main`:

- **Check Commit Messages** – runs `mise run check:commits` on the commits of a pull request.
- **Detect Changes** – determines which files/`docker/*` directories changed to scope the
  following jobs.
- **Check File Formatting** – runs `mise run check:format` on the repository.
- **Build Docker Image** (one job per image, e.g. `n8n`) – builds the image for
  the changed context, tags it based on the upstream base image version and the commit
  SHA, and pushes it to the GitHub Container Registry (`ghcr.io`) on pushes to `main`.

Dependencies (GitHub Actions, devcontainer features, mise tools, dprint plugins, and each Docker
image's base image/packages) are kept up to date automatically via
[Renovate](.github/renovate.json).

### Registry cleanup

[.github/workflows/cleanup.yml](.github/workflows/cleanup.yml) runs every Monday and removes
old images from the GitHub Container Registry for every `docker-images/*` package, including
images that are no longer defined in any `docker/*/metadata.json`:

- **Untagged images** older than one day are deleted, except for platform and attestation
  manifests that belong to a kept multi-arch image. The grace period protects images that
  are being pushed while the cleanup runs.
- **Tagged images** older than 90 days are deleted, but at least the 10 newest tagged
  images per package are always kept, regardless of their age.

## Contributing

- Ownership of specific paths is defined in [.github/CODEOWNERS](.github/CODEOWNERS).
- Please open a pull request against `main`
- CI must pass (commit message checks, formatting, and the Docker build for any changed image) before merging.
