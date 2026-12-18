#!/bin/sh
# Runs the built image read-only and checks the page, the SPA fallback and the API proxy.
set -eu
: "${IMAGE_REF:?Set IMAGE_REF}"
run_id="admin-web-smoke-${BUILD_NUMBER:-local}-$$"
CURL='curlimages/curl:8.17.0@sha256:935d9100e9ba842cdb060de42472c7ca90cfe9a7c96e4dacb55e79e560b3ff40'
mkdir -p ci-reports
cleanup() {
    docker logs "$run_id-web" >ci-reports/smoke-web.log 2>&1 || true
    docker rm -fv "$run_id-web" >/dev/null 2>&1 || true
    docker network rm "$run_id" >/dev/null 2>&1 || true
}
trap cleanup EXIT
docker network create "$run_id" >/dev/null
# No API runs here, so the proxy must answer 502 instead of crashing nginx.
docker run -d --name "$run_id-web" --network "$run_id" --network-alias web \
    --read-only --tmpfs /tmp:uid=101,gid=101 --tmpfs /etc/nginx/conf.d:uid=101,gid=101 \
    --cap-drop ALL --security-opt no-new-privileges:true \
    -e API_UPSTREAM=http://no-api.invalid:3000 -e IDENTITY_UPSTREAM=http://no-identity.invalid "$IMAGE_REF" >/dev/null
curl_in() { docker run --rm --network "$run_id" "$CURL" "$@"; }
curl_in --fail --silent --show-error --retry 30 --retry-all-errors --retry-delay 1 http://web:8080/healthz >/dev/null
curl_in --fail --silent --show-error http://web:8080/admin/ | grep -q '<div id="root">'
curl_in --fail --silent --show-error http://web:8080/admin/especialistas | grep -q '<div id="root">'
# Built assets are served under the base path.
asset=$(curl_in --fail --silent --show-error http://web:8080/admin/ | grep -o '/admin/assets/[^"]*\.js' | head -1)
[ -n "$asset" ] || { echo 'No script under /admin/assets/' >&2; exit 1; }
curl_in --fail --silent --show-error --output /dev/null "http://web:8080$asset"
status=$(curl_in --silent --output /dev/null --write-out '%{http_code} %{redirect_url}' http://web:8080/)
[ "$status" = '302 http://web:8080/admin/' ] || { echo "Expected / to redirect to /admin/, received $status" >&2; exit 1; }
headers=$(curl_in --silent --show-error --head http://web:8080/admin/)
printf '%s' "$headers" | grep -qi '^content-security-policy:'
# Neither upstream runs here: both proxies must answer 502 instead of crashing nginx.
for path in /api/v1/admin/variants /api/v1/sessions; do
    status=$(curl_in --silent --output /dev/null --write-out '%{http_code}' "http://web:8080$path")
    [ "$status" = 502 ] || { echo "Expected HTTP 502 for $path without upstreams, received $status" >&2; exit 1; }
done
# Only the session routes go to identity.
status=$(curl_in --silent --output /dev/null --write-out '%{http_code}' http://web:8080/api/v1/users)
[ "$status" = 404 ] || { echo "Expected HTTP 404 for /api/v1/users, received $status" >&2; exit 1; }
