FROM ghcr.io/skriptfabrik/fileenv:2.0.0 AS fileenv

FROM ghcr.io/sigbit/mcp-auth-proxy:v2.11.5

COPY --from=fileenv /usr/local/bin/fileenv /usr/local/bin/fileenv

ENTRYPOINT ["/usr/local/bin/fileenv", "/usr/local/bin/mcp-auth-proxy"]
