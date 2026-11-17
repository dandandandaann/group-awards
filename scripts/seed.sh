#!/usr/bin/env bash
# seed.sh - Seeds the GroupAwards API with test data (idempotent).
# Usage: BASE_URL=http://localhost/api bash scripts/seed.sh
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost/api}"
EMAIL="test@test.com"
PASSWORD="test@test.com"
DISPLAY_NAME="Test User"

log()  { echo "[seed] $*"; }
fail() { echo "[seed][ERROR] $*" >&2; exit 1; }

# Extract a JSON string value for a given key using grep/sed (no jq).
# Usage: extract_id '"id"' '<json body>'
extract_json_string() {
  local key="$1" body="$2"
  echo "$body" | grep -o "\"${key}\"[[:space:]]*:[[:space:]]*\"[^\"]*\"" \
    | head -n 1 | sed 's/.*:[[:space:]]*"//; s/"$//'
}

# HTTP helper: method, path, token (or empty), json body (or empty).
# Prints response body; sets global HTTP_CODE.
http() {
  local method="$1" path="$2" token="${3:-}" body="${4:-}"
  local args=(-sS -w '\n%{http_code}' -X "$method" "${BASE_URL}${path}")
  args+=(-H 'Content-Type: application/json')
  [ -n "$token" ] && args+=(-H "Authorization: Bearer $token")
  [ -n "$body" ] && args+=(-d "$body")
  local out
  out="$(curl "${args[@]}")" || fail "curl failed for $method $path"
  HTTP_CODE="$(echo "$out" | tail -n 1)"
  HTTP_BODY="$(echo "$out" | sed '$d')"
  # tolerate HTTP 0xx / non-numeric
  [[ "$HTTP_CODE" =~ ^[0-9]{3}$ ]] || fail "non-HTTP response from $method $path: $out"
}

# Assert status code is in the space-separated list, else print body and exit.
expect_any() {
  local allowed=" $1 " what="$2"
  case " $allowed " in
    *" $HTTP_CODE "*) return 0 ;;
  esac
  fail "$what: expected one of [$allowed], got $HTTP_CODE. Body: $HTTP_BODY"
}

expect() {
  local expected="$1" what="$2"
  if [ "$HTTP_CODE" != "$expected" ]; then
    fail "$what: expected HTTP $expected, got $HTTP_CODE. Body: $HTTP_BODY"
  fi
}

log "Seeding GroupAwards at $BASE_URL"

# 1. Register (or login) the test user.
log "Registering user $EMAIL..."
http POST /auth/register "" "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\",\"displayName\":\"$DISPLAY_NAME\"}"
if [ "$HTTP_CODE" = "201" ]; then
  log "Registered new user."
elif [ "$HTTP_CODE" = "409" ]; then
  log "User already registered (409), logging in instead..."
  http POST /auth/login "" "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}"
  expect 200 "login"
else
  fail "register: expected 201 or 409, got $HTTP_CODE. Body: $HTTP_BODY"
fi
TOKEN="$(extract_json_string "token" "$HTTP_BODY")"
[ -n "$TOKEN" ] || fail "could not extract token from auth response: $HTTP_BODY"
log "Got token."

# 2. Skip if user already has awards.
http GET /awards/mine "$TOKEN" ""
expect 200 "GET /awards/mine"
if echo "$HTTP_BODY" | grep -q '"title"'; then
  log "User already has awards; nothing to seed. Exiting."
  exit 0
fi
log "No existing awards; seeding 3 awards x 3 categories x 3 nominees."

# Generic helpers.
create_award() { # title description -> echoes award id
  http POST /awards "$TOKEN" "{\"title\":\"$1\",\"description\":\"$2\"}"
  expect_any "200 201" "create award '$1'"
  local id; id="$(extract_json_string "id" "$HTTP_BODY")"
  [ -n "$id" ] || fail "could not extract award id: $HTTP_BODY"
  echo "$id"
}
create_category() { # awardId name -> echoes category id
  http POST "/awards/$1/categories" "$TOKEN" "{\"name\":\"$2\"}"
  expect_any "200 201" "create category '$2'"
  local id; id="$(extract_json_string "id" "$HTTP_BODY")"
  [ -n "$id" ] || fail "could not extract category id: $HTTP_BODY"
  echo "$id"
}
create_nominee() { # categoryId name -> echoes nominee id
  http POST "/categories/$1/nominees" "$TOKEN" "{\"name\":\"$2\",\"description\":\"Nominee $2\"}"
  expect_any "200 201" "create nominee '$2'"
  local id; id="$(extract_json_string "id" "$HTTP_BODY")"
  [ -n "$id" ] || fail "could not extract nominee id: $HTTP_BODY"
  echo "$id"
}

CATEGORY_NAMES=("Melhor Filme" "Melhor Ator" "Melhor Diretor")
NOMINEE_NAMES=("Filme Alfa" "Filme Bravo" "Filme Charlie")

# Create full award structure; echoes "<awardId> <catId:nomineeId,...>" per award.
create_full_award() { # title description
  local award_id; award_id="$(create_award "$1" "$2")"
  local cats=""
  for cat_name in "${CATEGORY_NAMES[@]}"; do
    local cat_id; cat_id="$(create_category "$award_id" "$cat_name")"
    local noms=""
    for nom_name in "${NOMINEE_NAMES[@]}"; do
      local nom_id; nom_id="$(create_nominee "$cat_id" "$nom_name")"
      noms="${noms}${noms:+,}$nom_id"
    done
    cats="${cats}${cats:+ }$cat_id:$noms"
  done
  echo "$award_id|$cats"
}

# --- Award 1: stays in Draft (status 0) ---
log "Creating Award 1 (Premio Rascunho) - left in Draft."
create_full_award "Premio Rascunho" "Award kept in draft for testing." >/dev/null
log "Award 1 done (status 0)."

# --- Award 2: opened (status 1) ---
log "Creating Award 2 (Premio Aberto) - will be opened."
A2_LINE="$(create_full_award "Premio Aberto" "Award left open for voting tests.")"
A2="${A2_LINE%%|*}"
http POST "/awards/$A2/open" "$TOKEN" ""
expect 200 "open award 2"
log "Award 2 done (status 1)."

# --- Award 3: opened, voted, closed, revealed (status 2) ---
log "Creating Award 3 (Premio Encerrado) - open, vote, close, reveal."
A3_LINE="$(create_full_award "Premio Encerrado" "Award closed with revealed results.")"
A3="${A3_LINE%%|*}"
CATS3="${A3_LINE#*|}"
http POST "/awards/$A3/open" "$TOKEN" ""
expect 200 "open award 3"
for cat_entry in $CATS3; do
  cat_id="${cat_entry%%:*}"
  nom_ids="${cat_entry#*:}"
  first_nom="${nom_ids%%,*}"
  http PUT "/categories/$cat_id/vote" "$TOKEN" "{\"nomineeId\":\"$first_nom\"}"
  expect 200 "vote in category $cat_id"
done
http POST "/awards/$A3/close" "$TOKEN" ""
expect 200 "close award 3"
for cat_entry in $CATS3; do
  cat_id="${cat_entry%%:*}"
  http POST "/categories/$cat_id/reveal" "$TOKEN" ""
  expect 200 "reveal category $cat_id"
done
log "Award 3 done (status 2, all categories revealed)."

log "Seeding complete: 3 awards, 9 categories, 27 nominees."
