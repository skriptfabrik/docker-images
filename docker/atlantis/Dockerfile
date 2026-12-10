FROM ghcr.io/skriptfabrik/fileenv:1.2.0 AS fileenv

FROM ghcr.io/runatlantis/atlantis:v0.50.0

ENV FILEENV_EXCLUDE="ATLANTIS_GH_APP_KEY_FILE,ATLANTIS_GH_TOKEN_FILE,ATLANTIS_LANGUAGE_CONFIG_FILE,ATLANTIS_SSL_CERT_FILE,ATLANTIS_SSL_KEY_FILE,AWS_CONFIG_FILE,AWS_SHARED_CREDENTIALS_FILE,AWS_WEB_IDENTITY_TOKEN_FILE,AZURE_FEDERATED_TOKEN_FILE,SSL_CERT_FILE,TF_CLI_CONFIG_FILE"

COPY --from=fileenv /usr/local/bin/fileenv /usr/local/bin/fileenv

ENTRYPOINT ["/usr/local/bin/fileenv", "/usr/local/bin/docker-entrypoint.sh"]

CMD ["server"]
