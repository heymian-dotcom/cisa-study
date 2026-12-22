#!/usr/bin/env bash
# Installs or updates the private AI service in the owner's Google Cloud project.
# Run it in Google Cloud Shell. The OpenAI key is typed here, hidden, and goes
# straight to Secret Manager. It is never written to a file, a log or GitHub.
#
#   bash server/setup.sh [PROJECT_ID]            install or update
#   bash server/setup.sh [PROJECT_ID] --code     new set-up code (lost phone or password)
#   bash server/setup.sh [PROJECT_ID] --key      replace the OpenAI key
#   bash server/setup.sh [PROJECT_ID] --off      stop the service at once
set -euo pipefail

SERVICE=cisa-ai
REGION=${REGION:-asia-northeast1}
ORIGIN=https://heymian-dotcom.github.io
SECRET=cisa-ai-openai
RUNNER=cisa-ai-run
BUILDER=cisa-ai-build
HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)

say() { printf '\n\033[1m%s\033[0m\n' "$*"; }
note() { printf '%s\n' "$*"; }
stop() { printf '\n\033[1m停咗：%s\033[0m\n' "$*" >&2; exit 1; }
yes() { local a; read -rp "$1 [y/N] " a </dev/tty; [[ $a == [yY] ]]; }

command -v gcloud >/dev/null || stop '請喺 Google Cloud Shell 執行。'
PROJECT='' ACTION=install
for a in "$@"; do
  case $a in
    --code) ACTION=code ;; --key) ACTION=key ;; --off) ACTION=off ;;
    -*) stop "唔識呢個選項 $a" ;;
    *) PROJECT=$a ;;
  esac
done
if [[ -z $PROJECT ]]; then
  PROJECT=$(gcloud config get-value project 2>/dev/null || true)
  if [[ -z $PROJECT || $PROJECT == '(unset)' ]]; then
    say '你有以下項目：'
    gcloud projects list --format='value(projectId)' || stop '讀唔到項目。請先授權 Cloud Shell。'
    read -rp '輸入要用嘅項目 ID： ' PROJECT </dev/tty
  fi
fi
[[ $PROJECT =~ ^[a-z][a-z0-9-]{4,28}[a-z0-9]$ ]] || stop '項目 ID 唔啱格式。'
g() { gcloud "$@" --project="$PROJECT" --quiet; }
has() { g "$@" >/dev/null 2>&1; }
# New accounts and permissions take a moment to spread through Google Cloud.
again() { local i; for i in 1 2 3 4 5 6; do if "$@" >/dev/null 2>/tmp/cisa-ai-last; then return 0; fi; sleep $((i * 4)); done; sed -n 1,6p /tmp/cisa-ai-last >&2; return 1; }

NUMBER=$(gcloud projects describe "$PROJECT" --format='value(projectNumber)' 2>/dev/null) || stop "搵唔到項目 $PROJECT，或者冇權限。"
HOST="$SERVICE-$NUMBER.$REGION.run.app"
RUN_AS="$RUNNER@$PROJECT.iam.gserviceaccount.com"
BUILD_AS="$BUILDER@$PROJECT.iam.gserviceaccount.com"
IMAGE="$REGION-docker.pkg.dev/$PROJECT/$SERVICE/$SERVICE"
FIRST=no; has run services describe "$SERVICE" --region="$REGION" || FIRST=yes

ask_key() {
  local key
  say 'OpenAI 密鑰'
  note '喺 https://platform.openai.com/api-keys 開一條只俾 CISA 用嘅密鑰，貼喺下面。'
  note '輸入時畫面唔會顯示，貼完撳 Enter 就得。'
  read -rsp '密鑰： ' key </dev/tty; echo
  key=$(printf %s "$key" | tr -d '[:space:]')
  [[ $key =~ ^sk-[A-Za-z0-9_-]{20,}$ ]] || stop '呢個唔似 OpenAI 密鑰，未有儲存。'
  printf %s "$key" | g secrets versions add "$SECRET" --data-file=- >/dev/null || stop '儲存密鑰失敗。'
  unset key
  note '已經鎖入 Secret Manager。'
}
new_code() {
  # 24 letters, about 120 bits. Google Cloud keeps only its fingerprint.
  local raw; raw=$(LC_ALL=C tr -dc '23456789ABCDEFGHJKLMNPQRSTUVWXYZ' </dev/urandom | head -c 24 || true)
  [[ ${#raw} == 24 ]] || stop '產生設定碼失敗。'
  CODE_HASH=$(printf %s "$raw" | sha256sum | cut -d' ' -f1)
  CODE_UNTIL=$((($(date +%s) + 3600) * 1000))
  CODE=$(printf %s "$raw" | sed 's/..../&-/g;s/-$//')
}
show_code() {
  say '最後一步，喺手機開 App 設定登入'
  note "1. 開 $ORIGIN/cisa-study/#/ai"
  note '2. 填以下兩樣：'
  printf '\n   後台網址   \033[1m%s\033[0m\n   設定碼     \033[1m%s\033[0m\n\n' "$HOST" "$CODE"
  note '3. 自己定一個密碼，再用 Face ID 建立 passkey。'
  note '設定碼一小時內有效，只可以用一次。唔好俾人，亦唔好貼去對話度。後台網址就可以公開。'
}

case $ACTION in
  off)
    [[ $FIRST == no ]] || stop '未安裝，冇嘢可以停。'
    g run services remove-iam-policy-binding "$SERVICE" --region="$REGION" --member=allUsers --role=roles/run.invoker >/dev/null || true
    say '已停用。冇人（包括你）可以連到後台。想開返就再執行一次安裝。'; exit 0 ;;
  key)
    [[ $FIRST == no ]] || stop '未安裝。'
    ask_key
    g run services update "$SERVICE" --region="$REGION" --update-secrets="OPENAI_API_KEY=$SECRET:latest" >/dev/null || stop '更新失敗。'
    say '新密鑰已經生效。記得去 OpenAI 刪除舊嗰條。'; exit 0 ;;
  code)
    [[ $FIRST == no ]] || stop '未安裝。'
    note '新設定碼會換走現有嘅密碼同全部 passkey，學習紀錄會保留。'
    yes '繼續？' || exit 0
    new_code
    g run services update "$SERVICE" --region="$REGION" --update-env-vars="SETUP_HASH=$CODE_HASH,SETUP_UNTIL=$CODE_UNTIL" >/dev/null || stop '更新失敗。'
    show_code; exit 0 ;;
esac

say "CISA AI 後台　項目 $PROJECT　地區 $REGION"
note '會建立：Cloud Run 服務、Firestore 資料庫、一條密鑰、兩個只有最少權限嘅服務帳戶。'
note '冇人用嘅時候 Cloud Run 唔收費。OpenAI 用量照收費。'
note '香港唔喺 OpenAI 支援地區名單：https://developers.openai.com/api/docs/supported-countries'
note '喺名單以外使用，OpenAI 可能暫停帳戶。用唔用由你決定。'
yes '繼續？' || exit 0
[[ $(gcloud billing projects describe "$PROJECT" --format='value(billingEnabled)' 2>/dev/null || true) == True ]] ||
  stop "項目未連結帳單。請開 https://console.cloud.google.com/billing/linkedaccount?project=$PROJECT"

say '1 / 5　啟用服務'
g services enable run.googleapis.com firestore.googleapis.com secretmanager.googleapis.com artifactregistry.googleapis.com cloudbuild.googleapis.com iam.googleapis.com || stop '啟用失敗。'

say '2 / 5　服務帳戶同資料庫'
has iam service-accounts describe "$RUN_AS" || g iam service-accounts create "$RUNNER" --display-name='CISA AI runtime' >/dev/null
has iam service-accounts describe "$BUILD_AS" || g iam service-accounts create "$BUILDER" --display-name='CISA AI builder' >/dev/null
has firestore databases describe --database="$SERVICE" ||
  g firestore databases create --database="$SERVICE" --location="$REGION" --type=firestore-native --delete-protection >/dev/null || stop '建立資料庫失敗。'
# This service may use its own database and nothing else in the project.
again g projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$RUN_AS" --role=roles/datastore.user \
  --condition="title=cisa-ai-only,expression=resource.name=='projects/$PROJECT/databases/$SERVICE'" || stop '設定資料庫權限失敗。'

say '3 / 5　密鑰'
has secrets describe "$SECRET" || g secrets create "$SECRET" --replication-policy=user-managed --locations="$REGION" >/dev/null
again g secrets add-iam-policy-binding "$SECRET" --member="serviceAccount:$RUN_AS" --role=roles/secretmanager.secretAccessor || stop '設定密鑰權限失敗。'
if has secrets versions describe latest --secret="$SECRET"; then note '已經有密鑰，照用。想換就加 --key。'; else ask_key; fi

say '4 / 5　建置程式，大約兩至四分鐘'
has artifacts repositories describe "$SERVICE" --location="$REGION" || g artifacts repositories create "$SERVICE" --location="$REGION" --repository-format=docker >/dev/null
again g artifacts repositories add-iam-policy-binding "$SERVICE" --location="$REGION" --member="serviceAccount:$BUILD_AS" --role=roles/artifactregistry.writer || stop '設定倉庫權限失敗。'
TAG="$IMAGE:$(git -C "$HERE" rev-parse --short=12 HEAD 2>/dev/null || date +%s)"
if docker info >/dev/null 2>&1; then
  docker build --quiet --platform=linux/amd64 --tag "$TAG" "$HERE" >/dev/null || stop '建置失敗。'
  gcloud auth configure-docker "$REGION-docker.pkg.dev" --quiet >/dev/null 2>&1
  for i in 1 2 3; do docker push --quiet "$TAG" >/dev/null && break; [[ $i == 3 ]] && stop '上傳失敗，請再執行一次。'; sleep $((i * 5)); done
else
  again g projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$BUILD_AS" --role=roles/logging.logWriter --condition=None || stop '設定建置權限失敗。'
  again g projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$BUILD_AS" --role=roles/storage.objectViewer --condition=None || stop '設定建置權限失敗。'
  g builds submit "$HERE" --region="$REGION" --tag="$TAG" --service-account="projects/$PROJECT/serviceAccounts/$BUILD_AS" \
    --default-buckets-behavior=regional-user-owned-bucket >/dev/null || stop '建置失敗。'
fi

say '5 / 5　部署'
VARS="PROJECT=$PROJECT,DATABASE=$SERVICE,SERVICE=$SERVICE,APP_ORIGIN=$ORIGIN"
if [[ $FIRST == yes ]]; then new_code; VARS+=",SETUP_HASH=$CODE_HASH,SETUP_UNTIL=$CODE_UNTIL"; fi
g run deploy "$SERVICE" --region="$REGION" --image="$TAG" --service-account="$RUN_AS" --allow-unauthenticated \
  --min=0 --max=1 --concurrency=40 --cpu=1 --memory=512Mi --timeout=3600 --port=8080 \
  --update-env-vars="$VARS" --set-secrets="OPENAI_API_KEY=$SECRET:latest" >/dev/null || stop '部署失敗。'

for i in 1 2 3 4 5 6; do
  if curl -fsS --max-time 20 "https://$HOST/healthz" 2>/dev/null | grep -q cisa-ai; then
    say '後台已經行緊。'
    if [[ $FIRST == yes ]]; then show_code; else note '登入同紀錄照舊。'; fi
    exit 0
  fi
  sleep 5
done
stop "部署完成，但係連唔到 https://$HOST/healthz 。請影低成個畫面。"
