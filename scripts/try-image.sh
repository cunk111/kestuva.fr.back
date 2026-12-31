#!/usr/bin/env bash
# Runs the image as a host would: an empty PostgreSQL, the migration, the Demo User, the Products, then the server.
# Usage: scripts/try-image.sh kestuva-back:ci
set -euo pipefail

image=$1
site=http://127.0.0.1:4010
email=demo@example.com
password=a-fictional-password

fail() {
	echo "✗ $1" >&2
	podman logs kestuva-try-back >&2 || true
	exit 1
}
clean() { podman rm --force kestuva-try-back kestuva-try-database >/dev/null 2>&1 || true; }
trap clean EXIT
clean

echo "Without its configuration, the server refuses to start"
if refusal=$(podman run --rm "$image" 2>&1); then fail "it started"; fi
grep --quiet SITE_URL <<<"$refusal" || fail "it does not say what is missing"

# The containers share the network of the first one, so they reach each other at 127.0.0.1.
podman run --detach --name kestuva-try-database --publish 127.0.0.1:4010:4000 \
	--env POSTGRES_USER=kestuva --env POSTGRES_PASSWORD=fictional \
	docker.io/library/postgres:18.7-alpine >/dev/null
# On 127.0.0.1: while it creates the database, PostgreSQL answers on its socket only.
for _ in {1..30}; do
	podman exec kestuva-try-database pg_isready --quiet --host 127.0.0.1 && break
	sleep 1
done

settings=(
	--network container:kestuva-try-database
	--env SITE_URL=https://kestuva.example
	--env DATABASE_URL=postgres://kestuva:fictional@127.0.0.1/kestuva
	--env AUTH_SECRET=a-fictional-secret-for-this-test-only
	--env DEMO_USER_NAME=Demo
	--env DEMO_USER_EMAIL=$email
	--env DEMO_USER_PASSWORD=$password
)

echo "The image prepares the database"
podman run --rm "${settings[@]}" "$image" dist/commands/migrate-database.js || fail "no migration"
podman run --rm "${settings[@]}" "$image" dist/commands/save-demo-user.js || fail "no Demo User"
podman run --rm "${settings[@]}" "$image" dist/commands/save-products.js || fail "no Products"

echo "The Demo User signs in, and stays signed in"
podman run --detach --name kestuva-try-back "${settings[@]}" "$image" >/dev/null
curl --silent --fail --output /dev/null --retry 10 --retry-all-errors --retry-delay 1 $site/demo-user ||
	fail "the server does not answer"
answer=$(curl --silent --include $site/session --header 'content-type: application/json' \
	--data "{\"email\":\"$email\",\"password\":\"$password\"}")
grep --quiet '{"user":{"name":"Demo"}}' <<<"$answer" || fail "not signed in: $answer"
cookie=$(sed --quiet --regexp-extended 's/^set-cookie: ([^;]+);.*/\1/ip' <<<"$answer")
curl --silent $site/session --header "cookie: $cookie" | grep --quiet '"Demo"' || fail "signed out at once"

echo "The Shop has its Products"
curl --silent "$site/products?language=en" | grep --quiet '"spare-hook"' || fail "no Catalogue"
curl --silent "$site/products/spare-hook?language=en" | grep --quiet '"description"' || fail "no Product"

echo "✓ The image works"
