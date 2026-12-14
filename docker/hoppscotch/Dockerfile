FROM ghcr.io/skriptfabrik/fileenv:2.0.0 AS fileenv

FROM hoppscotch/hoppscotch:2026.11.1

ENV DATABASE_URL_TEMPLATE="postgresql://\${DATABASE_USER:urlencode}:\${DATABASE_PASSWORD:urlencode}@\${DATABASE_HOST:-localhost}:\${DATABASE_PORT:-5432}/\${DATABASE_NAME}"

COPY --from=fileenv /usr/local/bin/fileenv /usr/local/bin/fileenv

ENTRYPOINT ["/usr/local/bin/fileenv", "/sbin/tini", "--"]

CMD ["node", "/usr/src/app/aio_run.mjs"]
