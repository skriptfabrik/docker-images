# @skriptfabrik/docker-images/plane

Customized [Plane](https://plane.so/) images based on the official
[`makeplane/plane-aio-community`](https://hub.docker.com/r/makeplane/plane-aio-community),
[`makeplane/plane-backend`](https://hub.docker.com/r/makeplane/plane-backend), and
[`makeplane/plane-live`](https://hub.docker.com/r/makeplane/plane-live) images.

This context builds three separate images from three Dockerfiles:

- [Dockerfile.aio](Dockerfile.aio) – the Plane all-in-one community image (web, space,
  admin, API, workers, live server, and proxy in a single container), published as
  `plane-aio`.
- [Dockerfile.backend](Dockerfile.backend) – the Plane backend (API server by default),
  published as `plane-backend`.
- [Dockerfile.live](Dockerfile.live) – the Plane live collaboration server (powers the
  real-time rich text editor), published as `plane-live`.

Each image's version follows the upstream
`makeplane/plane-aio-community`/`makeplane/plane-backend`/`makeplane/plane-live` version
pinned in its Dockerfile
(`FROM makeplane/<plane-aio-community|plane-backend|plane-live>:<version>`); this is also
what CI uses to derive the published image tags for each image separately (see the
[root README](../../README.md#continuous-integration)).

## Changes over the upstream images

- **[`fileenv`](https://github.com/skriptfabrik/fileenv) entrypoint wrapper** – the
  `fileenv` binary is copied in from the
  [`ghcr.io/skriptfabrik/fileenv`](https://github.com/skriptfabrik/fileenv) image and set
  as `ENTRYPOINT` (in `plane-live` as the first step in front of the upstream
  `docker-entrypoint.sh`, kept so its `node` fallback for non-command arguments still
  applies), with the original startup command kept as `CMD`. Before starting the
  application, `fileenv` resolves any `<VAR>_FILE` environment variable into its
  corresponding `<VAR>` variable by reading the referenced file's contents (and unsets the
  `_FILE` variable afterwards) — this lets secrets (e.g. database credentials, the
  `SECRET_KEY`, `LIVE_SERVER_SECRET_KEY`) be supplied via mounted files or Docker/Swarm
  secrets instead of plain environment variables, without requiring any change in Plane
  itself. If a referenced file cannot be read, `fileenv` aborts and the container does not
  start.

- **Connection URL templates** – the images set default `*_TEMPLATE` values that
  `fileenv` expands into the connection URLs after resolving the `_FILE` variables
  (`plane-aio` and `plane-backend` all three, `plane-live` only `REDIS_URL_TEMPLATE`):

  ```text
  AMQP_URL_TEMPLATE=amqp://${RABBITMQ_USER:urlencode}:${RABBITMQ_PASSWORD:urlencode}@${RABBITMQ_HOST:-localhost}:${RABBITMQ_PORT:-5672}/${RABBITMQ_VHOST:urlencode}
  DATABASE_URL_TEMPLATE=postgresql://${DATABASE_USER:urlencode}:${DATABASE_PASSWORD:urlencode}@${DATABASE_HOST:-localhost}:${DATABASE_PORT:-5432}/${DATABASE_NAME}
  REDIS_URL_TEMPLATE=redis://${REDIS_USER:urlencode:-}:${REDIS_PASSWORD:urlencode:-}@${REDIS_HOST}:${REDIS_PORT:-6379}
  ```

  - `RABBITMQ_USER`, `RABBITMQ_PASSWORD`, and `RABBITMQ_VHOST` are required;
    `RABBITMQ_HOST` defaults to `localhost` and `RABBITMQ_PORT` to `5672`.
  - `DATABASE_USER`, `DATABASE_PASSWORD`, and `DATABASE_NAME` are required;
    `DATABASE_HOST` defaults to `localhost` and `DATABASE_PORT` to `5432`.
  - `REDIS_HOST` is required; `REDIS_USER` and `REDIS_PASSWORD` are optional and
    `REDIS_PORT` defaults to `6379`.

  User names, passwords, and the vhost are URL-encoded, so they may contain characters
  such as `@`, `:`, `/`, or `%` (e.g. the vhost `/` becomes `%2F`). This lets each
  connection's credentials be supplied as separate variables (e.g. the passwords via
  `DATABASE_PASSWORD_FILE` and `RABBITMQ_PASSWORD_FILE`) instead of having to construct
  the full connection URLs by hand. If one of the required variables is missing,
  `fileenv` aborts and the container does not start.

  **Breaking change:** the templates always take precedence over `AMQP_URL`,
  `DATABASE_URL`, and `REDIS_URL`. Unlike the former `docker-entrypoint.sh`, a `*_URL`
  supplied on its own is no longer kept, and the required variables above must be set. To
  keep supplying a complete connection URL, pass it through the template by setting the
  corresponding `_TEMPLATE` variable to the variable itself (in Compose files `$${...}`):

  ```yaml
  environment:
    DATABASE_URL: postgresql://plane:secret@postgres:5432/plane
    DATABASE_URL_TEMPLATE: $${DATABASE_URL}
  ```

  Any other template works as well, e.g.
  `postgresql://plane:${DATABASE_PASSWORD:urlencode}@postgres:5432/plane`.
  See the [fileenv template syntax](https://github.com/skriptfabrik/fileenv#templates).

## Usage

### All-in-one

```sh
docker run -it --rm \
  -p 80:80 \
  -e DOMAIN_NAME=plane.example.com \
  -e DATABASE_USER=plane \
  -e DATABASE_PASSWORD_FILE=/run/secrets/database_password \
  -e DATABASE_NAME=plane \
  -e DATABASE_HOST=postgres \
  -e REDIS_HOST=redis \
  -e RABBITMQ_USER=plane \
  -e RABBITMQ_PASSWORD_FILE=/run/secrets/rabbitmq_password \
  -e RABBITMQ_VHOST=plane \
  -e RABBITMQ_HOST=rabbitmq \
  -e SECRET_KEY_FILE=/run/secrets/secret_key \
  -v ./database_password:/run/secrets/database_password:ro \
  -v ./rabbitmq_password:/run/secrets/rabbitmq_password:ro \
  -v ./secret_key:/run/secrets/secret_key:ro \
  ghcr.io/skriptfabrik/docker-images/plane-aio:latest
```

The `plane-aio` image runs all Plane services in one container via the upstream
`/app/start.sh`. It still requires external PostgreSQL, Redis, RabbitMQ, and S3-compatible
object storage; see the
[official AIO documentation](https://developers.plane.so/self-hosting/methods/plane-aio)
for the full list of supported variables (e.g. the `AWS_*` storage settings).

### Separate services

```sh
docker run -it --rm \
  -p 8000:8000 \
  -e DATABASE_USER=plane \
  -e DATABASE_PASSWORD_FILE=/run/secrets/database_password \
  -e DATABASE_NAME=plane \
  -e DATABASE_HOST=postgres \
  -e REDIS_HOST=redis \
  -e RABBITMQ_USER=plane \
  -e RABBITMQ_PASSWORD_FILE=/run/secrets/rabbitmq_password \
  -e RABBITMQ_VHOST=plane \
  -e RABBITMQ_HOST=rabbitmq \
  -e SECRET_KEY_FILE=/run/secrets/secret_key \
  -v ./database_password:/run/secrets/database_password:ro \
  -v ./rabbitmq_password:/run/secrets/rabbitmq_password:ro \
  -v ./secret_key:/run/secrets/secret_key:ro \
  ghcr.io/skriptfabrik/docker-images/plane-backend:latest
```

The `plane-backend` image runs as the Plane API server by default
(`docker-entrypoint-api.sh`). It also covers the other backend roles (worker, beat-worker,
migrator), which are run by overriding `CMD` with the corresponding
`bin/docker-entrypoint-*.sh` script.

```sh
docker run -it --rm \
  -p 3100:3100 \
  -e API_BASE_URL=http://plane-backend:8000 \
  -e WEB_BASE_URL=https://plane.example.com \
  -e LIVE_SERVER_SECRET_KEY_FILE=/run/secrets/live_server_secret_key \
  -e REDIS_HOST=redis \
  -v ./live_server_secret_key:/run/secrets/live_server_secret_key:ro \
  ghcr.io/skriptfabrik/docker-images/plane-live:latest
```

The `plane-live` image only sets the `REDIS_URL` template described above (it has no
database/AMQP connections of its own); `AMQP_URL`/`DATABASE_URL` are only relevant to
`plane-aio` and `plane-backend`.

Refer to the
[official Plane self-hosting documentation](https://developers.plane.so/self-hosting/overview)
for environment variables and general configuration — these images do not change Plane's
runtime behavior beyond the `fileenv`-based secret resolution and connection URL templates
described above. Any environment variable Plane supports can alternatively be supplied as
`<VAR>_FILE` to have it resolved from a file at startup.
