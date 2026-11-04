# 조 앱 이미지(EKS arm64). 파이프라인(.gitlab-ci.yml)의 image 작업이 빌드한다. 고치지 않는다(공통 파일).
FROM node:22-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# 브라우저에 들어가는 공개 값(프로젝트 CI 변수에서). 비밀 키는 넣지 않는다
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY
RUN npm run build && npm prune --omit=dev

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=1000:1000 /app ./
USER 1000
EXPOSE 3000
CMD ["node_modules/.bin/next", "start", "-p", "3000"]
