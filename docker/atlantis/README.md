# @skriptfabrik/docker-images/atlantis

Customized [Atlantis](https://www.runatlantis.io/) image based on the official
[`runatlantis/atlantis`](https://github.com/runatlantis/atlantis/pkgs/container/atlantis)
image.

The image version follows the upstream `ghcr.io/runatlantis/atlantis` version pinned in the
[Dockerfile](Dockerfile) (`FROM ghcr.io/runatlantis/atlantis:<version>`); this is also what
CI uses to derive the published image tags (see the
[root README](../../README.md#continuous-integration)).

## Changes over the upstream image

- **[`fileenv`](https://github.com/skriptfabrik/fileenv) entrypoint wrapper** – the
  `fileenv` binary is copied in from the
  [`ghcr.io/skriptfabrik/fileenv`](https://github.com/skriptfabrik/fileenv) image and set
  as the first `ENTRYPOINT` step in front of the upstream `docker-entrypoint.sh` (kept, so
  its `dumb-init` signal handling, subcommand detection and `/docker-entrypoint.d/` hooks
  still apply), with the original `server` command kept as `CMD`. Before starting the
  application, `fileenv` resolves any `<VAR>_FILE` environment variable into its
  corresponding `<VAR>` variable by reading the referenced file's contents (and unsets the
  `_FILE` variable afterwards) — this lets secrets (e.g. `ATLANTIS_GH_WEBHOOK_SECRET`,
  `ATLANTIS_GITLAB_TOKEN`, `ATLANTIS_API_SECRET`, `ATLANTIS_WEB_PASSWORD`,
  `ATLANTIS_REDIS_PASSWORD`) be supplied via mounted files or Docker/Swarm secrets instead
  of plain environment variables, without requiring any change in Atlantis itself. If a
  referenced file cannot be read, `fileenv` aborts and the container does not start.

  The following variables are excluded from `fileenv` via `FILEENV_EXCLUDE`, because their
  values are file paths consumed as such rather than secret references:

  - Atlantis flags that natively take a file path — `ATLANTIS_GH_APP_KEY_FILE`,
    `ATLANTIS_GH_TOKEN_FILE`, `ATLANTIS_LANGUAGE_CONFIG_FILE`, `ATLANTIS_SSL_CERT_FILE`,
    and `ATLANTIS_SSL_KEY_FILE` — are left to Atlantis.
  - Common path variables of the tools Atlantis runs (the environment is passed on to
    Terraform/OpenTofu and its providers) — `AWS_CONFIG_FILE`,
    `AWS_SHARED_CREDENTIALS_FILE`, `AWS_WEB_IDENTITY_TOKEN_FILE`,
    `AZURE_FEDERATED_TOKEN_FILE`, `SSL_CERT_FILE`, and `TF_CLI_CONFIG_FILE` — are left
    untouched.

## Usage

```sh
docker run -it --rm \
  -p 4141:4141 \
  -e ATLANTIS_ATLANTIS_URL=https://atlantis.example.com \
  -e ATLANTIS_REPO_ALLOWLIST=github.com/example/* \
  -e ATLANTIS_DEFAULT_TF_VERSION=1.14.0 \
  -e ATLANTIS_GH_USER=atlantis-bot \
  -e ATLANTIS_GH_TOKEN_FILE=/run/secrets/gh_token \
  -e ATLANTIS_GH_WEBHOOK_SECRET_FILE=/run/secrets/gh_webhook_secret \
  -v ./gh_token:/run/secrets/gh_token:ro \
  -v ./gh_webhook_secret:/run/secrets/gh_webhook_secret:ro \
  -v atlantis-data:/home/atlantis \
  ghcr.io/skriptfabrik/docker-images/atlantis:latest
```

The upstream image ships without a Terraform/OpenTofu binary, so
`ATLANTIS_DEFAULT_TF_VERSION` (or `--default-tf-version`) is required: Atlantis downloads
that version on startup and refuses to start without it.

Refer to the
[official Atlantis server configuration documentation](https://www.runatlantis.io/docs/server-configuration)
for supported flags/environment variables, volumes, and general configuration — this image
does not change Atlantis' runtime behavior beyond the `fileenv`-based secret resolution
described above. Any environment variable Atlantis supports can alternatively be supplied
as `<VAR>_FILE` to have it resolved from a file at startup.
