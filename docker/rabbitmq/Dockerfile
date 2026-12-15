FROM ghcr.io/skriptfabrik/fileenv:2.0.0 AS fileenv

FROM rabbitmq:4.4.2-management

COPY --from=fileenv /usr/local/bin/fileenv /usr/local/bin/fileenv

ENTRYPOINT ["/usr/local/bin/fileenv", "docker-entrypoint.sh"]

CMD ["rabbitmq-server"]
