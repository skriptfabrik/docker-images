# @skriptfabrik/docker-images/hoppscotch

Customized [Hoppscotch](https://hoppscotch.io/) image based on the official
[`hoppscotch/hoppscotch`](https://hub.docker.com/r/hoppscotch/hoppscotch) image.

The image version follows the upstream `hoppscotch/hoppscotch` version pinned in the
[Dockerfile](Dockerfile) (`FROM hoppscotch/hoppscotch:<version>`); this is also what CI
uses to derive the published image tags (see the
[root README](../../README.md#continuous-integration)).

## Changes over the upstream image

- **[`fileenv`](https://github.com/skriptfabrik/fileenv) entrypoint wrapper** – the
  `fileenv` binary is copied in from the
  [`ghcr.io/skriptfabrik/fileenv`](https://github.com/skriptfabrik/fileenv) image and set
  as the first `ENTRYPOINT` step in front of the upstream `tini` init (kept, so signal
  forwarding and zombie reaping for the processes started by Hoppscotch still apply),
  with the original startup command kept as `CMD`. Before starting the application,
  `fileenv` resolves any `<VAR>_FILE` environment variable into its corresponding `<VAR>`
  variable by reading the referenced file's contents (and unsets the `_FILE` variable
  afterwards) — this lets secrets (e.g. database credentials) be supplied via mounted
  files or Docker/Swarm secrets instead of plain environment variables, without requiring
  any change in Hoppscotch itself. If a referenced file cannot be read, `fileenv` aborts
  and the container does not start.

- **`DATABASE_URL` template** – the image sets a default `DATABASE_URL_TEMPLATE` that
  `fileenv` expands into `DATABASE_URL` after resolving the `_FILE` variables:

  ```text
  postgresql://${DATABASE_USER:urlencode}:${DATABASE_PASSWORD:urlencode}@${DATABASE_HOST:-localhost}:${DATABASE_PORT:-5432}/${DATABASE_NAME}
  ```

  `DATABASE_USER`, `DATABASE_PASSWORD`, and `DATABASE_NAME` are required;
  `DATABASE_HOST` defaults to `localhost` and `DATABASE_PORT` to `5432`. User name and
  password are URL-encoded, so they may contain characters such as `@`, `:`, `/`, or `%`.
  This lets the database credentials be supplied as separate variables (e.g. the
  password via `DATABASE_PASSWORD_FILE`) instead of having to construct the full
  connection URL by hand. If one of the required variables is missing, `fileenv` aborts
  and the container does not start.

  **Breaking change:** the template always takes precedence over `DATABASE_URL`. Unlike
  the former `docker-entrypoint.sh`, a `DATABASE_URL` supplied on its own is no longer
  kept. To keep supplying a complete connection URL, pass it through the template by
  setting `DATABASE_URL_TEMPLATE` to `${DATABASE_URL}` (in Compose files `$${DATABASE_URL}`):

  ```yaml
  environment:
    DATABASE_URL: postgresql://hoppscotch:secret@postgres:5432/hoppscotch
    DATABASE_URL_TEMPLATE: $${DATABASE_URL}
  ```

  Any other template works as well, e.g.
  `postgresql://hoppscotch:${DATABASE_PASSWORD:urlencode}@postgres:5432/hoppscotch`.
  See the [fileenv template syntax](https://github.com/skriptfabrik/fileenv#templates).

## Usage

```sh
docker run -it --rm \
  -p 3000:3000 \
  -e DATABASE_USER=hoppscotch \
  -e DATABASE_PASSWORD_FILE=/run/secrets/database_password \
  -e DATABASE_NAME=hoppscotch \
  -e DATABASE_HOST=postgres \
  -v ./database_password:/run/secrets/database_password:ro \
  ghcr.io/skriptfabrik/docker-images/hoppscotch:latest
```

Refer to the [official Hoppscotch documentation](https://docs.hoppscotch.io/) for
environment variables, volumes, and general configuration — this image does not change
Hoppscotch's runtime behavior beyond the `fileenv`-based secret resolution and
`DATABASE_URL` template described above. Any environment variable Hoppscotch supports can
alternatively be supplied as `<VAR>_FILE` to have it resolved from a file at startup.
