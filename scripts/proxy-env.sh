# Sourced by container-build.sh in optional proxy mode.
if [[ ! "$SOCKS5_UPSTREAM" =~ ^127\.0\.0\.1:[0-9]{1,5}$ || ! "${PROXY_PORT:-18118}" =~ ^[0-9]{1,5}$ ]]; then
    echo "Expected a loopback SOCKS upstream and numeric adapter port." >&2
    exit 2
fi
proxy_port="${PROXY_PORT:-18118}"
proxy_config="$work/privoxy.conf"
printf 'listen-address 127.0.0.1:%s\nforward-socks5t / %s .\n' "$proxy_port" "$SOCKS5_UPSTREAM" > "$proxy_config"
privoxy --no-daemon "$proxy_config" &
proxy_pid=$!
for attempt in {1..30}; do
    kill -0 "$proxy_pid" 2>/dev/null || { echo "Proxy adapter exited" >&2; exit 1; }
    if (echo > "/dev/tcp/127.0.0.1/$proxy_port") 2>/dev/null; then break; fi
    sleep 0.2
done
export HTTP_PROXY="http://127.0.0.1:$proxy_port"
export HTTPS_PROXY="$HTTP_PROXY" http_proxy="$HTTP_PROXY" https_proxy="$HTTP_PROXY"
export NO_PROXY="${PROXY_BYPASS:-localhost,127.0.0.1}"
export no_proxy="$NO_PROXY"
export ELECTRON_GET_USE_PROXY=1 GLOBAL_AGENT_HTTP_PROXY="$HTTP_PROXY" GLOBAL_AGENT_HTTPS_PROXY="$HTTP_PROXY" GLOBAL_AGENT_NO_PROXY="$NO_PROXY"
curl --fail --silent --show-error --head --location --max-time 45 https://github.com/electron/electron/releases >/dev/null
echo "Proxy connectivity check passed."
