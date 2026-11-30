
FROM ghcr.io/cirruslabs/android-sdk:36

USER root

# Instalar Node.js 22 para el proyecto Expo/React Native
RUN apt-get update && apt-get install -y curl xz-utils && \
    curl -fsSL https://nodejs.org/dist/v22.22.1/node-v22.22.1-linux-x64.tar.xz \
    -o /tmp/node.tar.xz && \
    tar -xJf /tmp/node.tar.xz -C /usr/local --strip-components=1 && \
    rm /tmp/node.tar.xz && \
    apt-get clean && rm -rf /var/lib/apt/lists/*

WORKDIR /workspace

ENV NODE_ENV=development

CMD ["bash"]
