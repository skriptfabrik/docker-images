FROM ghcr.io/skriptfabrik/fileenv:2.0.0 AS fileenv

FROM infisical/infisical:v0.167.28

ENV DB_CONNECTION_URI_TEMPLATE="postgres://\${DB_USER:urlencode}:\${DB_PASSWORD:urlencode}@\${DB_HOST:-localhost}:\${DB_PORT:-5432}/\${DB_NAME}" \
    REDIS_URL_TEMPLATE="redis://\${REDIS_USER:urlencode:-}:\${REDIS_PASSWORD:urlencode:-}@\${REDIS_HOST:-localhost}:\${REDIS_PORT:-6379}"

COPY --from=fileenv /usr/local/bin/fileenv /usr/local/bin/fileenv

ENTRYPOINT ["/usr/local/bin/fileenv", "/usr/local/bin/docker-entrypoint.sh"]

CMD ["./standalone-entrypoint.sh"]
