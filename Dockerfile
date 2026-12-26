FROM node:22-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 make g++ git rsync ca-certificates libgtk-3-0 libnss3 \
    libasound2 libgbm1 libxss1 libxtst6 libx11-xcb1 libdrm2 \
    libatk-bridge2.0-0 libcups2 libxcomposite1 libxdamage1 libxrandr2 \
    libnotify4 libsecret-1-0 fakeroot xz-utils file privoxy curl \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /workspace
ENV HOME=/tmp/ghostdeck-home
ENV ELECTRON_CACHE=/tmp/ghostdeck-home/.cache/electron
ENV ELECTRON_BUILDER_CACHE=/tmp/ghostdeck-home/.cache/electron-builder
RUN mkdir -p /tmp/ghostdeck-home && chmod 1777 /tmp/ghostdeck-home
USER node
ENTRYPOINT ["bash", "/workspace/scripts/container-build.sh"]
