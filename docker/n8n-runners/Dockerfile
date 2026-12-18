FROM ghcr.io/skriptfabrik/fileenv:2.0.0 AS fileenv

FROM n8nio/runners:3.7.4

COPY --from=fileenv /usr/local/bin/fileenv /usr/local/bin/fileenv

ENTRYPOINT ["/usr/local/bin/fileenv", "tini", "--", "/usr/local/bin/task-runner-launcher"]

CMD ["javascript", "python"]
