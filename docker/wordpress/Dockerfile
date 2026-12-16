# Staging WordPress image = the stock image + WP-CLI baked in (HO-082).
# Replaces the hand-copied, ephemeral /tmp/wp-cli.phar (HO-064), which was lost on every
# container recreate. Usage: docker exec malachy-wp wp --allow-root <command>
FROM wordpress:6.7-php8.2-apache

# The phar is verified against the SHA-512 published beside it in the official wp-cli/builds repo.
# `less` is absent from the base image, so PAGER=cat keeps `wp help` working.
RUN set -eux; \
    base=https://raw.githubusercontent.com/wp-cli/builds/gh-pages/phar; \
    curl -fsSL -o /usr/local/bin/wp "$base/wp-cli.phar"; \
    echo "$(curl -fsSL "$base/wp-cli.phar.sha512")  /usr/local/bin/wp" | sha512sum -c -; \
    chmod +x /usr/local/bin/wp; \
    php /usr/local/bin/wp --allow-root --version
ENV PAGER=cat
