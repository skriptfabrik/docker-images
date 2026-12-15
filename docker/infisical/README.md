# @skriptfabrik/docker-images/infisical

Customized [Infisical](https://infisical.com/) image based on the official
[`infisical/infisical`](https://hub.docker.com/r/infisical/infisical) image.

The image version follows the upstream `infisical/infisical` version pinned in the
[Dockerfile](Dockerfile) (`FROM infisical/infisical:<version>`); this is also what CI uses
to derive the published image tags (see the [root README](../../README.md#continuous-integration)).

## Changes over the upstream image

- **[`fileenv`](https://github.com/skriptfabrik/fileenv) entrypoint wrapper** – the
  `fileenv` binary is copied in from the
  [`ghcr.io/skriptfabrik/fileenv`](https://github.com/skriptfabrik/fileenv) image and set
  as the first `ENTRYPOINT` step in front of the upstream `docker-entrypoint.sh` (kept, so
  its `node` fallback for non-command arguments still applies), with the original
  `./standalone-entrypoint.sh` command kept as `CMD`. Before starting the application,
  `fileenv` resolves any `<VAR>_FILE` environment variable into its corresponding `<VAR>`
  variable by reading the referenced file's contents (and unsets the `_FILE` variable
  afterwards) — this lets secrets (e.g. database credentials, the encryption key) be
  supplied via mounted files or Docker/Swarm secrets instead of plain environment
  variables, without requiring any change in Infisical itself. If a referenced file cannot
  be read, `fileenv` aborts and the container does not start.

- **`DB_CONNECTION_URI` and `REDIS_URL` templates** – the image sets default
  `DB_CONNECTION_URI_TEMPLATE` and `REDIS_URL_TEMPLATE` values that `fileenv` expands into
  `DB_CONNECTION_URI` and `REDIS_URL` after resolving the `_FILE` variables:

  ```text
  postgres://${DB_USER:urlencode}:${DB_PASSWORD:urlencode}@${DB_HOST:-localhost}:${DB_PORT:-5432}/${DB_NAME}
  redis://${REDIS_USER:urlencode:-}:${REDIS_PASSWORD:urlencode:-}@${REDIS_HOST:-localhost}:${REDIS_PORT:-6379}
  ```

  User names and passwords are URL-encoded, so they may contain characters such as `@`,
  `:`, `/`, or `%`. This lets the credentials be supplied as separate variables (e.g. the
  password via `DB_PASSWORD_FILE`) instead of having to construct the full connection
  strings by hand. If one of the required variables (see below) is missing, `fileenv`
  aborts and the container does not start.

  **Breaking change:** the templates always take precedence over `DB_CONNECTION_URI` and
  `REDIS_URL`. Unlike the former `docker-entrypoint.sh`, a `DB_CONNECTION_URI` or
  `REDIS_URL` supplied on its own is no longer kept, and `DB_USER`, `DB_PASSWORD`, and
  `DB_NAME` are now required. To keep supplying a complete connection string, pass it
  through the template by setting the corresponding `_TEMPLATE` variable to the variable
  itself (in Compose files `$${...}`):

  ```yaml
  environment:
    DB_CONNECTION_URI: postgres://infisical:secret@postgres:5432/infisical
    DB_CONNECTION_URI_TEMPLATE: $${DB_CONNECTION_URI}
    REDIS_URL: redis://redis:6379
    REDIS_URL_TEMPLATE: $${REDIS_URL}
  ```

  Any other template works as well, e.g.
  `postgres://infisical:${DB_PASSWORD:urlencode}@postgres:5432/infisical`.
  See the [fileenv template syntax](https://github.com/skriptfabrik/fileenv#templates).

  **Redis Sentinel/Cluster:** Infisical prefers `REDIS_URL` over `REDIS_SENTINEL_HOSTS`
  and `REDIS_CLUSTER_HOSTS`, and the default template always produces a URL, so
  Sentinel/Cluster settings would be ignored (as they were with the former
  `docker-entrypoint.sh`). To use Sentinel or Cluster, set `REDIS_URL_TEMPLATE` to an
  empty value: `REDIS_URL` then ends up empty and Infisical falls back to the
  Sentinel/Cluster configuration.

## Environment variables

| Variable                     | Default     | Description                                                                   |
| ---------------------------- | ----------- | ----------------------------------------------------------------------------- |
| `DB_CONNECTION_URI_TEMPLATE` | see above   | Template that `fileenv` expands into `DB_CONNECTION_URI`.                     |
| `DB_USER`                    | _(unset)_   | Postgres username for the `DB_CONNECTION_URI` template. Required.             |
| `DB_PASSWORD`                | _(unset)_   | Postgres password for the `DB_CONNECTION_URI` template. Required.             |
| `DB_HOST`                    | `localhost` | Postgres host for the `DB_CONNECTION_URI` template.                           |
| `DB_PORT`                    | `5432`      | Postgres port for the `DB_CONNECTION_URI` template.                           |
| `DB_NAME`                    | _(unset)_   | Postgres database name for the `DB_CONNECTION_URI` template. Required.        |
| `REDIS_URL_TEMPLATE`         | see above   | Template that `fileenv` expands into `REDIS_URL`; empty for Sentinel/Cluster. |
| `REDIS_USER`                 | _(empty)_   | Optional Redis username (ACL user) for the `REDIS_URL` template.              |
| `REDIS_PASSWORD`             | _(empty)_   | Optional Redis password for the `REDIS_URL` template.                         |
| `REDIS_HOST`                 | `localhost` | Redis host for the `REDIS_URL` template.                                      |
| `REDIS_PORT`                 | `6379`      | Redis port for the `REDIS_URL` template.                                      |

Any environment variable Infisical supports (e.g. `ENCRYPTION_KEY`, `AUTH_SECRET`,
`SITE_URL`) can alternatively be supplied as `<VAR>_FILE` to have it resolved from a file
at startup, see above. Refer to the
[official Infisical documentation](https://infisical.com/docs/self-hosting/configuration/envars)
for these and other supported environment variables — this image does not change
Infisical's runtime behavior beyond the `fileenv`-based secret resolution and the
`DB_CONNECTION_URI` and `REDIS_URL` templates described above.

## Usage

```sh
docker run -it --rm \
  -p 8080:8080 \
  -e ENCRYPTION_KEY_FILE=/run/secrets/encryption_key \
  -e AUTH_SECRET_FILE=/run/secrets/auth_secret \
  -e SITE_URL=http://localhost:8080 \
  -e DB_USER=infisical \
  -e DB_PASSWORD_FILE=/run/secrets/db_password \
  -e DB_HOST=postgres \
  -e DB_NAME=infisical \
  -e REDIS_HOST=redis \
  -v ./encryption_key:/run/secrets/encryption_key:ro \
  -v ./auth_secret:/run/secrets/auth_secret:ro \
  -v ./db_password:/run/secrets/db_password:ro \
  ghcr.io/skriptfabrik/docker-images/infisical:latest
```
