#!/usr/bin/env bash
# Installs or updates the private AI service in the owner's Google Cloud project.
# Run it in Google Cloud Shell. The OpenAI key is typed here, hidden, and goes
# straight to Secret Manager. It is never written to a file, a log or GitHub.
# Running it again is always safe: it goes on from where it stopped.
#
#   bash server/setup.sh [PROJECT_ID]            install or update
#   bash server/setup.sh [PROJECT_ID] --code     new set-up code (lost phone or password)
#   bash server/setup.sh [PROJECT_ID] --key      replace the OpenAI key
#   bash server/setup.sh [PROJECT_ID] --off      switch the service off
set -Eeuo pipefail
# Messages go to the screen even from inside a command whose output is put aside.
exec 4>&2

SERVICE=cisa-ai
REGION=${REGION:-asia-northeast1}
ORIGIN=https://heymian-dotcom.github.io
SECRET=cisa-ai-openai
RUNNER=cisa-ai-run
BUILDER=cisa-ai-build
HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
WORK=$(mktemp -d)
STEP='準備'

say() { printf '\n\033[1m%s\033[0m\n' "$*"; }
note() { printf '%s\n' "$*"; }
stop() { trap - ERR; printf '\n\033[1m停咗：%s\033[0m\n' "$*" >&4; exit 1; }
detail() { [[ -s $WORK/err ]] && { printf 'Google 嘅訊息：\n' >&4; grep -v '^$' "$WORK/err" | tail -n 5 >&4; } || true; }
FAILED='再執行一次同一條指令，就會由呢度繼續。仲係唔得就影低畫面。'
trap 'detail; stop "喺「$STEP」出錯。$FAILED"' ERR
trap 'rm -rf "$WORK"' EXIT
yes() { local a=''; read -rp "$1 [y/N] " a </dev/tty; [[ $a == [yY] ]]; }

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

# yes, no, or stop. A network fault must never look like "not installed".
has() {
  local i
  for i in 1 2 3; do
    if g "$@" >/dev/null 2>"$WORK/err"; then return 0; fi
    if grep -qiE 'NOT_FOUND|not found|could not be found|cannot find|does not exist|was not found' "$WORK/err"; then return 1; fi
    # A service that was never switched on has nothing in it.
    if grep -qiE 'SERVICE_DISABLED|has not been used in project' "$WORK/err"; then return 1; fi
    sleep $((i * 3))
  done
  detail; stop '讀唔到現況。請檢查網絡同 Cloud Shell 授權，然後再執行一次。'
}
# New services, accounts and permissions take a moment to spread through Google Cloud.
again() {
  local i
  for i in 1 2 3 4 5 6 7; do
    if "$@" >/dev/null 2>"$WORK/err"; then return 0; fi
    if grep -qiE 'already exists|ALREADY_EXISTS' "$WORK/err"; then return 0; fi
    sleep $((i * 4))
  done
  return 1
}

NUMBER=$(gcloud projects describe "$PROJECT" --format='value(projectNumber)' 2>/dev/null) || stop "搵唔到項目 $PROJECT，或者冇權限。"
HOST="$SERVICE-$NUMBER.$REGION.run.app"
RUN_AS="$RUNNER@$PROJECT.iam.gserviceaccount.com"
BUILD_AS="$BUILDER@$PROJECT.iam.gserviceaccount.com"
IMAGE="$REGION-docker.pkg.dev/$PROJECT/$SERVICE/$SERVICE"
FIRST=no; has run services describe "$SERVICE" --region="$REGION" || FIRST=yes

ask_key() {
  local key=''
  say 'OpenAI 密鑰'
  note '喺 https://platform.openai.com/api-keys 開一條只俾 CISA 用嘅密鑰，貼喺下面。'
  note '輸入時畫面唔會顯示，貼完撳 Enter 就得。'
  read -rsp '密鑰： ' key </dev/tty; echo
  key=$(printf %s "$key" | tr -d '[:space:]')
  [[ $key =~ ^sk-[A-Za-z0-9_-]{20,}$ ]] || stop '呢個唔似 OpenAI 密鑰，未有儲存。再執行一次可以重新輸入。'
  printf %s "$key" | g secrets versions add "$SECRET" --data-file=- >/dev/null 2>"$WORK/err" || { detail; stop '儲存密鑰失敗。'; }
  unset key
  note '已經鎖入 Secret Manager。'
}
# Asks the running service. Prints: yes (has an owner), no (waits for set-up), closed or down.
state() {
  local i body status limit=${1:-20}
  for ((i = 1; i <= limit; i++)); do
    status=$(curl -sS --max-time 20 -o "$WORK/up" -w '%{http_code}' "https://$HOST/v1/up" 2>/dev/null || true)
    body=$(cat "$WORK/up" 2>/dev/null || true)
    if [[ $status == 200 && $body == *cisa-ai* ]]; then [[ $body == *'"owner":true'* ]] && echo yes || echo no; return; fi
    sleep 6
  done
  [[ $status == 403 ]] && echo closed || echo down
}
unreachable() {
  if [[ $1 == closed ]]; then stop "程式已經部署，但係 Google 唔俾外面連入去。可能係公司帳戶嘅限制，請用私人 Google 帳戶嘅項目，或者過十分鐘再執行一次。"; fi
  stop "程式已經部署，但係連唔到 https://$HOST/v1/up 。過幾分鐘再執行一次同一條指令。"
}
commands() {
  note ''
  note '以後要用嘅指令（喺 Cloud Shell 貼上）：'
  local get="cd ~ && { git -C cisa-study pull --ff-only || git clone --depth 1 https://github.com/heymian-dotcom/cisa-study; } && bash cisa-study/server/setup.sh $PROJECT"
  note "  更新　　　　　$get"
  note "  重新設定登入　$get --code"
  note "  換 OpenAI 密鑰　$get --key"
  note "  即刻停用　　　$get --off"
}
# 24 letters, about 120 bits. Google Cloud keeps only its fingerprint.
give_code() {
  local raw hash until owner
  raw=$(LC_ALL=C tr -dc '23456789ABCDEFGHJKLMNPQRSTUVWXYZ' </dev/urandom | head -c 24 || true)
  [[ ${#raw} == 24 ]] || stop '產生設定碼失敗。'
  hash=$(printf %s "$raw" | sha256sum | cut -d' ' -f1)
  until=$((($(date +%s) + 3600) * 1000))
  again g run services update "$SERVICE" --region="$REGION" --scaling=auto --min=0 --max=1 --update-env-vars="SETUP_HASH=$hash,SETUP_UNTIL=$until" || { detail; stop '儲存設定碼失敗。再執行一次就會有新嘅設定碼。'; }
  owner=$(state 20)
  [[ $owner == yes || $owner == no ]] || unreachable "$owner"
  say '最後一步，喺手機開 App 設定登入'
  note "1. 開 $ORIGIN/cisa-study/#/ai/setup"
  note '2. 填以下兩樣：'
  printf '\n   後台網址   \033[1m%s\033[0m\n   設定碼     \033[1m%s\033[0m\n\n' "$HOST" "$(printf %s "$raw" | sed 's/..../&-/g;s/-$//')"
  note '3. 自己定一個密碼，再用 Face ID 建立 passkey。'
  note '設定碼一小時內有效，只可以用一次。唔好俾人，亦唔好貼去對話度。後台網址就可以公開。'
  commands
}

case $ACTION in
  off)
    STEP='停用'
    [[ $FIRST == no ]] || stop '未安裝，冇嘢可以停。'
    g run services update "$SERVICE" --region="$REGION" --scaling=0 >/dev/null 2>"$WORK/err" ||
      { detail; stop "停用唔成功，後台仲開緊！請即刻去 https://platform.openai.com/api-keys 刪除密鑰，再試一次。"; }
    say '已停用。冇人（包括你）可以開始新嘅對話。'
    note '進行中嘅通話最多幾分鐘內會斷。想開返就再執行一次安裝。'
    exit 0 ;;
  key)
    STEP='更換密鑰'
    [[ $FIRST == no ]] || stop '未安裝。'
    ask_key
    again g run services update "$SERVICE" --region="$REGION" --update-secrets="OPENAI_API_KEY=$SECRET:latest" || { detail; stop '更新失敗。新密鑰已經儲存，再執行一次安裝就會生效。'; }
    say '新密鑰已經生效。記得去 OpenAI 刪除舊嗰條。'; exit 0 ;;
  code)
    STEP='重新設定登入'
    [[ $FIRST == no ]] || stop '未安裝。'
    note '新設定碼會換走現有嘅密碼同全部 passkey，學習紀錄會保留。'
    yes '繼續？' || exit 0
    give_code; exit 0 ;;
esac

say "CISA AI 後台　項目 $PROJECT　地區 $REGION"
note '會建立：Cloud Run 服務、Firestore 資料庫、一條密鑰、兩個只有最少權限嘅服務帳戶。'
note '後台有人用先開，閒置約十五分鐘後自動停，通常每月得幾美元。如果長期有人亂撞個網址，最多大約每月 US$50。'
note '想安心啲，可以設定提醒：https://console.cloud.google.com/billing/budgets 。OpenAI 用量另計。'
note '請先核對 OpenAI 支援地區：https://developers.openai.com/api/docs/supported-countries'
yes '繼續？' || exit 0
STEP='核對帳單'
[[ $(gcloud billing projects describe "$PROJECT" --format='value(billingEnabled)' 2>/dev/null || true) == True ]] ||
  stop "項目未連結帳單。請開 https://console.cloud.google.com/billing/linkedaccount?project=$PROJECT"

STEP='啟用服務'; say '1 / 5　啟用服務'
again g services enable run.googleapis.com firestore.googleapis.com secretmanager.googleapis.com artifactregistry.googleapis.com cloudbuild.googleapis.com iam.googleapis.com

STEP='服務帳戶同資料庫'; say '2 / 5　服務帳戶同資料庫'
has iam service-accounts describe "$RUN_AS" || again g iam service-accounts create "$RUNNER" --display-name='CISA AI runtime'
has iam service-accounts describe "$BUILD_AS" || again g iam service-accounts create "$BUILDER" --display-name='CISA AI builder'
has firestore databases describe --database="$SERVICE" ||
  again g firestore databases create --database="$SERVICE" --location="$REGION" --type=firestore-native --delete-protection
# This service may use its own database and nothing else in the project.
again g projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$RUN_AS" --role=roles/datastore.user \
  --condition="title=cisa-ai-only,expression=resource.name=='projects/$PROJECT/databases/$SERVICE'"

STEP='密鑰'; say '3 / 5　密鑰'
has secrets describe "$SECRET" || again g secrets create "$SECRET" --replication-policy=user-managed --locations="$REGION"
again g secrets add-iam-policy-binding "$SECRET" --member="serviceAccount:$RUN_AS" --role=roles/secretmanager.secretAccessor
if has secrets versions describe latest --secret="$SECRET"; then note '已經有密鑰，照用。想換就加 --key。'; else ask_key; fi

STEP='建置程式'; say '4 / 5　建置程式，大約兩至四分鐘'
has artifacts repositories describe "$SERVICE" --location="$REGION" || again g artifacts repositories create "$SERVICE" --location="$REGION" --repository-format=docker
TAG="$IMAGE:$(git -C "$HERE" rev-parse --short=12 HEAD 2>/dev/null || date +%s)"
here() {
  docker info >/dev/null 2>&1 || return 1
  gcloud auth configure-docker "$REGION-docker.pkg.dev" --quiet >/dev/null 2>&1 || return 1
  docker build --quiet --platform=linux/amd64 --tag "$TAG" "$HERE" >/dev/null 2>"$WORK/err" || return 1
  local i
  for i in 1 2 3; do docker push --quiet "$TAG" >/dev/null 2>"$WORK/err" && return 0; sleep $((i * 5)); done
  return 1
}
if ! here; then
  note '改用 Google Cloud Build 建置。'
  again g artifacts repositories add-iam-policy-binding "$SERVICE" --location="$REGION" --member="serviceAccount:$BUILD_AS" --role=roles/artifactregistry.writer
  again g projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$BUILD_AS" --role=roles/logging.logWriter --condition=None
  again g projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$BUILD_AS" --role=roles/storage.objectViewer --condition=None
  cat >"$WORK/build.yaml" <<YAML
steps:
- name: gcr.io/cloud-builders/docker
  args: [build, --platform=linux/amd64, --tag, '$TAG', .]
images: ['$TAG']
serviceAccount: projects/$PROJECT/serviceAccounts/$BUILD_AS
options: {logging: CLOUD_LOGGING_ONLY}
YAML
  again g builds submit "$HERE" --config="$WORK/build.yaml"
fi

STEP='部署'; say '5 / 5　部署'
deploy() {
  # Always-on CPU while an instance lives: work goes on when a phone screen locks.
  g run deploy "$SERVICE" --region="$REGION" --image="$TAG" --service-account="$RUN_AS" "$1" \
    --min=0 --max=1 --scaling=auto --concurrency=200 --cpu=1 --memory=1Gi --no-cpu-throttling --timeout=3600 --port=8080 \
    --update-env-vars="PROJECT=$PROJECT,DATABASE=$SERVICE,HOST=$HOST,APP_ORIGIN=$ORIGIN" --set-secrets="OPENAI_API_KEY=$SECRET:latest" >/dev/null 2>"$WORK/err"
}
# The sign-in is inside the service. Google's own check would keep the phone out.
deploy --no-invoker-iam-check || { sleep 15; deploy --no-invoker-iam-check; } || deploy --allow-unauthenticated || { detail; stop "部署失敗。$FAILED"; }
OWNER=$(state 30)
case $OWNER in
  yes) say '後台已經更新好。登入同紀錄照舊。'; commands ;;
  no) give_code ;;
  *) unreachable "$OWNER" ;;
esac
