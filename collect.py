# -*- coding: utf-8 -*-
"""
아웃픽(OutPick) 인기 영상 수집기 — 매일 쌓는 버전

매일 한 번 실행하면:
  1. 지역(한국/미국/유럽)별 유튜브 인기 목록을 받아요. (쇼츠는 버림)
  2. 카테고리마다 '최근 7일, 4~20분' / '최근 7일, 20분 이상' 영상을 조회수 순으로 검색해요.
  3. 영상이 100개가 안 되는 조건은 남은 검색 횟수로 더 찾아요.
  4. 그동안 쌓인 모든 영상의 조회수를 새로 받아서, 어제보다 얼마나 늘었는지(급상승) 계산해요.
  5. 채널 정보(이름, 사진, 구독자 수)를 받아요.
  6. 결과를 저장해요.
       data/pool.json   : 쌓인 영상과 조회수 기록 (지우면 처음부터 다시 쌓여요)
       data/snapshot_날짜.csv : 오늘 기준 영상 목록 (엑셀용)
       web/data/*.js    : 웹 화면용 데이터 (지역별로 나눠서 저장)

준비물: 같은 폴더에 api_key.txt (API 키 한 줄)
실행:   python collect.py
"""

import csv
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone

# ================= 설정 =================
# 지역 이름: (유튜브 국가 코드 목록, 검색 언어)
#   유럽은 영국·독일·프랑스를 묶었어요. 인기 목록은 세 나라 모두 받고,
#   검색은 할당량을 아끼려고 하루에 한 나라씩 돌아가며 해요.
GROUPS = {
    "한국": (["KR"], "ko"),
    "미국": (["US"], "en"),
    "유럽": (["GB", "DE", "FR"], None),
}

# 화면 주소와 파일 이름에 쓰는 지역 영문 이름
GROUP_IDS = {"한국": "kr", "미국": "us", "유럽": "eu"}

# 검색할 카테고리 (유튜브 카테고리 번호)
CATEGORY_IDS = ["1", "2", "10", "15", "17", "19", "20", "22", "23", "24", "25", "26", "27", "28"]

SHORTS_MAX_SECONDS = 180      # 이 길이 이하는 쇼츠로 보고 버려요
BUCKETS = [("3~10분", 181, 600), ("10분 이상", 601, 10**9)]
TARGET_PER_CONDITION = 100    # 조건(지역×카테고리×길이)마다 목표 영상 수
KEEP_DAYS = 30                # 올린 지 이 기간이 지난 영상은 목록에서 빼요
SEARCH_DAYS = 7               # 기본 검색 기간
SEARCH_DAYS_TOPUP = 30        # 영상이 모자란 조건은 이 기간까지 넓혀서 찾아요
SEARCH_DAILY_LIMIT = 90       # 하루 검색 횟수 상한 (유튜브 한도 100번에서 여유 10번)
CHART_MAX_PAGES = 4           # 인기 목록은 최대 4페이지(200개)까지
WEB_MAX_PER_CONDITION = 300   # 웹 화면에는 조건마다 상위 300개만 내보내요
HISTORY_DAYS = 8              # 조회수 기록은 최근 8일치만 보관

# 그 지역 영상으로 인정하는 기준: 채널 국가 또는 영상 언어
#   (검색의 '지역'은 '그 나라에서 볼 수 있는 영상'일 뿐이라, 해외 영상이 섞여 들어와요.
#    그래서 받아온 뒤 채널 국가·영상 언어로 한 번 더 걸러요.)
LOCAL_RULES = {
    "한국": {"countries": {"KR"}, "langs": {"ko"}},
    "미국": {"countries": {"US"}, "langs": {"en"}},
    "유럽": {"countries": {"GB", "DE", "FR", "ES", "IT", "NL", "BE", "AT", "CH", "IE",
                           "PL", "SE", "DK", "NO", "FI", "PT"},
             "langs": {"de", "fr", "es", "it", "nl", "pl", "sv", "da", "no", "nb", "fi", "pt", "en-gb"}},
}
UPLOADS_CHANNELS_PER_GROUP = 400   # 지역마다 최근 업로드를 확인할 현지 채널 수 (채널당 1유닛)
MIN_VIEWS_UPLOADS = 10000          # 채널 업로드에서 가져온 영상은 조회수 1만 이상만

FALLBACK_CATEGORY_NAMES = {
    "1": "영화/애니메이션", "2": "자동차", "10": "음악", "15": "반려동물/동물", "17": "스포츠",
    "19": "여행/이벤트", "20": "게임", "22": "인물/블로그", "23": "코미디", "24": "엔터테인먼트",
    "25": "뉴스/정치", "26": "노하우/스타일", "27": "교육", "28": "과학기술", "29": "비영리/사회운동",
}
# =======================================

API_BASE = "https://www.googleapis.com/youtube/v3"
HERE = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(HERE, "data")
WEB_DIR = os.path.join(HERE, "web")
POOL_PATH = os.path.join(DATA_DIR, "pool.json")

usage = {"units": 0, "search": 0}
TODAY = datetime.now(timezone.utc).strftime("%Y-%m-%d")  # 이번 실행 날짜(UTC). main()에서 다시 정해요.


class QuotaExceeded(Exception):
    pass


# ---------- 기본 도구 ----------

def load_api_key():
    # GitHub에서 돌 때는 비밀 값(YOUTUBE_API_KEY)에서, 내 컴퓨터에서는 api_key.txt에서 읽어요.
    env_key = re.sub(r"[^A-Za-z0-9_\-]", "", os.environ.get("YOUTUBE_API_KEY", ""))
    if env_key:
        print(f"읽은 키(비밀 값): {env_key[:4]}...{env_key[-4:]} (총 {len(env_key)}글자)")
        return env_key
    path = os.path.join(HERE, "api_key.txt")
    if not os.path.exists(path):
        sys.exit("api_key.txt 파일이 없어요. collect.py와 같은 폴더에 만들고 API 키를 한 줄로 적어 주세요.")
    with open(path, encoding="utf-8-sig") as f:
        key = re.sub(r"[^A-Za-z0-9_\-]", "", f.read())
    if not key:
        sys.exit("api_key.txt 파일이 비어 있어요. API 키를 적어 주세요.")
    print(f"읽은 키: {key[:4]}...{key[-4:]} (총 {len(key)}글자)")
    return key


def call_api(endpoint, params, key):
    """유튜브 API 호출. 성공하면 (결과, None), 실패하면 (None, 에러메시지)."""
    params = dict(params, key=key)
    url = f"{API_BASE}/{endpoint}?{urllib.parse.urlencode(params)}"
    if endpoint == "search":
        usage["search"] += 1
    else:
        usage["units"] += 1
    try:
        with urllib.request.urlopen(url, timeout=30) as resp:
            return json.loads(resp.read().decode("utf-8")), None
    except urllib.error.HTTPError as e:
        try:
            body = json.loads(e.read().decode("utf-8"))
            reason = body["error"]["errors"][0].get("reason", "")
            message = body["error"].get("message", "")
        except Exception:
            reason, message = "", str(e)
        if reason in ("quotaExceeded", "dailyLimitExceeded", "rateLimitExceeded"):
            raise QuotaExceeded(f"{reason} {message}")
        return None, f"{e.code} {reason} {message}".strip()
    except urllib.error.URLError as e:
        return None, f"인터넷 연결 문제: {e.reason}"


def parse_duration(iso):
    m = re.fullmatch(r"P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?", iso or "")
    if not m:
        return 0
    d, h, mi, s = (int(x) if x else 0 for x in m.groups())
    return d * 86400 + h * 3600 + mi * 60 + s


def bucket_of(seconds):
    for name, lo, hi in BUCKETS:
        if lo <= seconds <= hi:
            return name
    return None  # 쇼츠(3분 이하)나 라이브(0초)는 None


def parse_time(text):
    try:
        return datetime.strptime(text, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
    except (ValueError, TypeError):
        return None


def quota_day(now):
    """유튜브 할당량은 미국 태평양 시간 자정에 초기화돼요. (UTC-8 기준으로 계산)"""
    return (now - timedelta(hours=8)).strftime("%Y-%m-%d")


def chunks(items, size):
    for i in range(0, len(items), size):
        yield items[i:i + size]


# ---------- 저장소 ----------

def load_pool():
    if os.path.exists(POOL_PATH):
        with open(POOL_PATH, encoding="utf-8") as f:
            return json.load(f)
    return {"videos": {}, "channels": {}, "categories": {}, "state": {}}


def save_pool(pool):
    os.makedirs(DATA_DIR, exist_ok=True)
    tmp = POOL_PATH + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(pool, f, ensure_ascii=False)
    os.replace(tmp, POOL_PATH)  # 저장 도중 꺼져도 기존 파일이 깨지지 않게


def pool_key(group, video_id):
    return f"{group}|{video_id}"


# ---------- 1. 카테고리 이름 ----------

def update_category_names(pool, key):
    for cid, name in FALLBACK_CATEGORY_NAMES.items():
        pool["categories"].setdefault(cid, name)
    data, err = call_api("videoCategories", {"part": "snippet", "regionCode": "KR", "hl": "ko"}, key)
    if data:
        for c in data.get("items", []):
            pool["categories"][c["id"]] = c["snippet"]["title"]


# ---------- 2. 인기 목록 ----------

def collect_charts(key, found):
    """found: {group: set(video_id)} 에 인기 목록 영상 ID를 모아요."""
    for group, (codes, _) in GROUPS.items():
        for code in codes:
            got = 0
            for cat in [""] + CATEGORY_IDS:
                token = None
                for _ in range(CHART_MAX_PAGES):
                    params = {"part": "contentDetails", "chart": "mostPopular",
                              "regionCode": code, "maxResults": 50}
                    if cat:
                        params["videoCategoryId"] = cat
                    if token:
                        params["pageToken"] = token
                    data, err = call_api("videos", params, key)
                    if err or not data:
                        break  # 인기 목록이 없는 카테고리는 에러가 정상
                    for v in data.get("items", []):
                        secs = parse_duration(v.get("contentDetails", {}).get("duration"))
                        if bucket_of(secs):  # 쇼츠·라이브 제외
                            found[group].add(v["id"])
                            got += 1
                    token = data.get("nextPageToken")
                    if not token:
                        break
            print(f"  인기 목록 {group}({code}): 쇼츠 빼고 {got}개")


# ---------- 3. 검색 ----------

def search_once(key, code, lang, cat, duration, days, token=None):
    params = {
        "part": "snippet", "type": "video", "order": "viewCount", "maxResults": 50,
        "regionCode": code, "videoCategoryId": cat, "videoDuration": duration,
        "publishedAfter": (datetime.now(timezone.utc) - timedelta(days=days)).strftime("%Y-%m-%dT%H:%M:%SZ"),
    }
    if lang:
        params["relevanceLanguage"] = lang
    if token:
        params["pageToken"] = token
    data, err = call_api("search", params, key)
    if err or not data:
        return [], None
    ids = [it["id"]["videoId"] for it in data.get("items", []) if it.get("id", {}).get("videoId")]
    return ids, data.get("nextPageToken")


def search_budget(pool, now):
    state = pool["state"]
    today = quota_day(now)
    if state.get("searchDay") != today:
        state["searchDay"], state["searchUsed"] = today, 0
    return max(SEARCH_DAILY_LIMIT - state["searchUsed"], 0)


def collect_search(pool, key, found, now):
    budget = search_budget(pool, now)
    if budget == 0:
        print("  오늘 검색 횟수를 이미 다 썼어요. 검색은 건너뛰고 조회수만 갱신할게요.")
        return []
    day_index = int(now.strftime("%j"))
    next_pages = []  # (지역, 코드, 언어, 카테고리, 길이조건, 다음페이지토큰)
    used = 0
    for group, (codes, lang) in GROUPS.items():
        code = codes[day_index % len(codes)]  # 유럽은 하루 한 나라씩 돌아가며
        for cat in CATEGORY_IDS:
            for duration in ("medium", "long"):
                if used >= budget:
                    break
                ids, token = search_once(key, code, lang, cat, duration, SEARCH_DAYS)
                used += 1
                found[group].update(ids)
                if token:
                    next_pages.append((group, code, lang, cat, duration, token))
    pool["state"]["searchUsed"] += used
    print(f"  기본 검색 {used}번 완료")
    return next_pages


def topup_search(pool, key, now, next_pages, found_new):
    """영상이 100개가 안 되는 조건에 남은 검색 횟수를 써요."""
    budget = search_budget(pool, now)
    if budget == 0:
        return
    counts = condition_counts(pool)
    dur_bucket = {"medium": "3~10분", "long": "10분 이상"}
    # 1) 다음 페이지가 있는 조건 중 가장 모자란 곳부터
    candidates = []
    for group, code, lang, cat, duration, token in next_pages:
        have = counts.get((group, cat, dur_bucket[duration]), 0)
        if have < TARGET_PER_CONDITION:
            candidates.append((have, group, code, lang, cat, duration, token, SEARCH_DAYS))
    # 2) 다음 페이지가 없는데 모자란 조건은 기간을 30일로 넓혀서
    paged = {(g, c, d) for g, _, _, c, d, _ in next_pages}
    for group, (codes, lang) in GROUPS.items():
        for cat in CATEGORY_IDS:
            for duration in ("medium", "long"):
                have = counts.get((group, cat, dur_bucket[duration]), 0)
                if have < TARGET_PER_CONDITION and (group, cat, duration) not in paged:
                    candidates.append((have, group, codes[0], lang, cat, duration, None, SEARCH_DAYS_TOPUP))
    candidates.sort(key=lambda c: c[0])
    used = 0
    for have, group, code, lang, cat, duration, token, days in candidates:
        if used >= budget:
            break
        ids, _ = search_once(key, code, lang, cat, duration, days, token)
        used += 1
        found_new[group].update(ids)
    pool["state"]["searchUsed"] += used
    if used:
        print(f"  부족한 조건 추가 검색 {used}번 완료")


# ---------- 4. 영상 정보 갱신 ----------

def refresh_videos(pool, key, found, now, include_pool=True, min_views=0):
    """새로 찾은 영상 (+ include_pool이면 기존 영상 전부)의 조회수/길이/카테고리를 받아 저장소에 반영해요."""
    today = now.strftime("%Y-%m-%d")
    wanted = {}  # video_id -> set(group)
    if include_pool:
        for k, v in pool["videos"].items():
            wanted.setdefault(v["id"], set()).add(v["group"])
    for group, ids in found.items():
        for vid in ids:
            wanted.setdefault(vid, set()).add(group)

    info = {}
    ids = list(wanted)
    for n, batch in enumerate(chunks(ids, 50), start=1):
        if n % 40 == 0:
            print(f"    영상 정보 {min(n * 50, len(ids))}/{len(ids)}개 받는 중...", flush=True)
        # hl(번역 제목)을 쓰지 않아요: 유튜브가 자동 번역한 한국어 제목 때문에 해외 영상이 한국 영상처럼 보였어요.
        data, err = call_api("videos", {"part": "snippet,contentDetails,statistics,topicDetails",
                                        "id": ",".join(batch)}, key)
        if err or not data:
            continue
        for v in data.get("items", []):
            info[v["id"]] = v

    cutoff = now - timedelta(days=KEEP_DAYS)
    new_videos = {}
    for vid, groups in wanted.items():
        v = info.get(vid)
        if not v:
            continue  # 삭제·비공개된 영상
        sn, cd, st = v["snippet"], v.get("contentDetails", {}), v.get("statistics", {})
        published = parse_time(sn.get("publishedAt"))
        secs = parse_duration(cd.get("duration"))
        if not published or published < cutoff or not bucket_of(secs):
            continue
        topics = [t.rsplit("/", 1)[-1] for t in v.get("topicDetails", {}).get("topicCategories", [])]
        views = int(st.get("viewCount", 0) or 0)
        lang = (sn.get("defaultAudioLanguage") or sn.get("defaultLanguage") or "").lower()
        for group in groups:
            k = pool_key(group, vid)
            old = pool["videos"].get(k, {})
            if not old and views < min_views:
                continue
            history = dict(old.get("history", {}))
            history[today] = views
            history = dict(sorted(history.items())[-HISTORY_DAYS:])
            new_videos[k] = {
                "id": vid, "group": group,
                "title": sn.get("title", ""), "lang": lang,
                "tags": " ".join(sn.get("tags", []))[:200],  # 단어 검색용
                "channelId": sn.get("channelId", ""), "channel": sn.get("channelTitle", ""),
                "categoryId": sn.get("categoryId", ""), "topics": topics,
                "seconds": secs, "published": sn.get("publishedAt", ""),
                "views": views, "likes": int(st.get("likeCount", 0) or 0),
                "history": history,
                "firstSeen": old.get("firstSeen", today),
            }
    if include_pool:
        pool["videos"] = new_videos   # 30일 지난 영상은 여기서 자연스럽게 빠져요
    else:
        pool["videos"].update(new_videos)


# ---------- 5. 채널 정보 ----------

def refresh_channels(pool, key, only_missing=False):
    """채널 정보 받기. only_missing이면 아직 정보가 없는 채널만 받아요(할당량 절약)."""
    ids = sorted({v["channelId"] for v in pool["videos"].values() if v["channelId"]})
    if only_missing:
        ids = [c for c in ids if c not in pool["channels"]]
        channels = dict(pool["channels"])
    else:
        channels = {}
    for batch in chunks(ids, 50):
        data, err = call_api("channels", {"part": "snippet,statistics", "id": ",".join(batch)}, key)
        if err or not data:
            continue
        for c in data.get("items", []):
            sn, st = c["snippet"], c.get("statistics", {})
            thumbs = sn.get("thumbnails", {})
            subs = None if st.get("hiddenSubscriberCount") else int(st.get("subscriberCount", 0) or 0)
            old = pool["channels"].get(c["id"], {})
            subs_hist = dict(old.get("subsHistory", {}))
            if subs is not None:
                subs_hist[TODAY] = subs
            subs_hist = dict(sorted(subs_hist.items())[-HISTORY_DAYS:])
            channels[c["id"]] = {
                "title": sn.get("title", ""),
                "thumb": (thumbs.get("medium") or thumbs.get("default") or {}).get("url", ""),
                "subs": subs, "subsHistory": subs_hist,
                "videoCount": int(st.get("videoCount", 0) or 0),
                "country": sn.get("country", ""),
            }
    pool["channels"] = channels


# ---------- 6. 현지 영상만 남기기 ----------

HAN_CHARS = re.compile(r"[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\U00020000-\U0002fa1f]")
KANA_CHARS = re.compile(r"[\u3040-\u30ff\u31f0-\u31ff\uff66-\uff9f]")
HANGUL_CHARS = re.compile(r"[\uac00-\ud7a3\u1100-\u11ff\u3130-\u318f]")
OTHER_WORDS = re.compile(r"[^\W\d_\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u3040-\u30ff\u31f0-\u31ff"
                         r"\uac00-\ud7a3\u1100-\u11ff\u3130-\u318f]+")


def mostly_han(title):
    """제목이 대부분 한자(중국어)면 True. 한자는 한 글자, 한글도 한 글자, 영어 등은 한 단어를 한 칸으로 세서
    한자가 절반 이상이면 해당돼요. 가나가 섞인 일본어 제목과, 한자가 조금 섞인 한국어 제목은 해당되지 않아요."""
    if KANA_CHARS.search(title or ""):
        return False
    han = len(HAN_CHARS.findall(title or ""))
    if not han:
        return False
    units = han + len(HANGUL_CHARS.findall(title)) + len(OTHER_WORDS.findall(title))
    return han / units >= 0.5


def is_local(v, channel, group):
    """채널 국가가 그 지역이거나, (채널 국가가 비어 있을 때) 영상 언어가 그 지역 언어면 현지 영상.
    단, 제목이 대부분 한자인 영상은 채널 국가와 상관없이 빼요. (중화권 채널이 국가만 미국 등으로 적어 둔 경우)"""
    if mostly_han(v.get("title", "")):
        return False
    rule = LOCAL_RULES[group]
    country = (channel or {}).get("country", "") or ""
    if country:
        return country in rule["countries"]
    lang = (v.get("lang") or "").lower()
    if not lang:
        return False
    return lang in rule["langs"] or lang.split("-")[0] in rule["langs"]


def prune_nonlocal(pool):
    before = len(pool["videos"])
    pool["videos"] = {k: v for k, v in pool["videos"].items()
                      if is_local(v, pool["channels"].get(v["channelId"]), v["group"])}
    removed = before - len(pool["videos"])
    if removed:
        print(f"  현지 영상이 아닌 {removed}개를 뺐어요")


# ---------- 7. 현지 채널의 최근 업로드 ----------

def collect_channel_uploads(pool, key, found, now):
    """현지 채널로 확인된 곳의 최근 업로드를 받아요. 검색 횟수를 쓰지 않고 채널당 1유닛만 들어요."""
    cutoff = now - timedelta(days=KEEP_DAYS)
    for group in GROUPS:
        # 그 지역에서 급상승 합계가 큰 현지 채널부터
        score = {}
        for v in pool["videos"].values():
            if v["group"] == group:
                score[v["channelId"]] = score.get(v["channelId"], 0) + trend_of(v, now)[0]
        top = sorted(score, key=lambda c: -score[c])[:UPLOADS_CHANNELS_PER_GROUP]
        got = 0
        for n, cid in enumerate(top, start=1):
            if n % 50 == 0:
                print(f"    {group}: 채널 {n}/{len(top)}곳 확인 중...", flush=True)
            if not cid.startswith("UC"):
                continue
            data, err = call_api("playlistItems", {"part": "contentDetails", "maxResults": 50,
                                                   "playlistId": "UU" + cid[2:]}, key)
            if err or not data:
                continue
            for it in data.get("items", []):
                cd = it.get("contentDetails", {})
                published = parse_time(cd.get("videoPublishedAt"))
                if published and published >= cutoff and cd.get("videoId"):
                    found[group].add(cd["videoId"])
                    got += 1
        print(f"  {group}: 현지 채널 {len(top)}곳에서 최근 영상 {got}개 확인", flush=True)

def trend_of(v, now):
    """급상승 점수: 하루 동안 늘어난 조회수. 기록이 하루치뿐이면 '올린 뒤 하루 평균'으로 대신해요."""
    hist = sorted(v.get("history", {}).items())
    if len(hist) >= 2:
        (d1, v1), (d2, v2) = hist[-2], hist[-1]
        days = max((datetime.strptime(d2, "%Y-%m-%d") - datetime.strptime(d1, "%Y-%m-%d")).days, 1)
        return max(round((v2 - v1) / days), 0), True
    published = parse_time(v["published"])
    days = max((now - published).total_seconds() / 86400, 1) if published else 1
    return round(v["views"] / days), False


def prev_trend_of(v):
    """어제의 급상승 값(그제 → 어제 증가량). 기록이 사흘치 이상일 때만 있어요. 순위 변동 계산에 써요."""
    hist = sorted(v.get("history", {}).items())
    if len(hist) < 3:
        return None
    (d1, v1), (d2, v2) = hist[-3], hist[-2]
    days = max((datetime.strptime(d2, "%Y-%m-%d") - datetime.strptime(d1, "%Y-%m-%d")).days, 1)
    return max(round((v2 - v1) / days), 0)


def prev_views_of(v):
    hist = sorted(v.get("history", {}).items())
    return hist[-2][1] if len(hist) >= 2 else None


def subs_gain_of(c):
    """구독자 하루 증가량. (유튜브가 구독자 수를 반올림해서 주기 때문에 큰 채널은 대략적인 값이에요)"""
    hist = sorted((c.get("subsHistory") or {}).items())
    if len(hist) < 2:
        return None
    (d1, s1), (d2, s2) = hist[-2], hist[-1]
    days = max((datetime.strptime(d2, "%Y-%m-%d") - datetime.strptime(d1, "%Y-%m-%d")).days, 1)
    return round((s2 - s1) / days)


def condition_counts(pool):
    counts = {}
    for v in pool["videos"].values():
        b = bucket_of(v["seconds"])
        if b:
            k = (v["group"], v["categoryId"], b)
            counts[k] = counts.get(k, 0) + 1
    return counts


# ---------- 6. 내보내기 ----------

def export(pool, now):
    collected_at = datetime.now().strftime("%Y-%m-%d %H:%M")
    rows = []
    for v in pool["videos"].values():
        trend, measured = trend_of(v, now)
        rows.append(dict(v, bucket=bucket_of(v["seconds"]), trend=trend, measured=measured,
                         prev=prev_trend_of(v), prevViews=prev_views_of(v),
                         isNew=(v.get("firstSeen") == TODAY != pool["state"].get("firstRunDay"))))

    # 엑셀용 스냅샷
    os.makedirs(DATA_DIR, exist_ok=True)
    csv_path = os.path.join(DATA_DIR, f"snapshot_{datetime.now().strftime('%Y%m%d_%H%M')}.csv")
    if os.environ.get("OUTPICK_NO_CSV"):  # GitHub에서는 엑셀 파일을 만들지 않아요(저장 공간 절약)
        csv_path = None
    with open(csv_path or os.devnull, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["지역", "카테고리", "길이구간", "제목", "채널", "길이(초)", "조회수",
                    "급상승(하루 증가)", "급상승 실측여부", "좋아요", "올린날짜", "영상주소"])
        for r in sorted(rows, key=lambda r: (r["group"], r["categoryId"], r["bucket"], -r["trend"])):
            w.writerow([r["group"], pool["categories"].get(r["categoryId"], r["categoryId"]), r["bucket"],
                        r["title"], r["channel"], r["seconds"], r["views"], r["trend"],
                        "실측" if r["measured"] else "추정", r["likes"], r["published"][:10],
                        f"https://www.youtube.com/watch?v={r['id']}"])

    # 웹용: 조건마다 상위 N개만
    by_cond = {}
    for r in rows:
        by_cond.setdefault((r["group"], r["categoryId"], r["bucket"]), []).append(r)
    web_videos = []
    recent_cut = (now - timedelta(days=7)).strftime("%Y-%m-%dT%H:%M:%SZ")
    for lst in by_cond.values():
        lst.sort(key=lambda r: -r["trend"])
        # '최근 7일' 필터에서도 영상이 충분하도록: 30일 전체 상위 N개 + 7일 이내 상위 N개
        recent = [r for r in lst if r["published"] >= recent_cut][:WEB_MAX_PER_CONDITION]
        picked = {id(r) for r in lst[:WEB_MAX_PER_CONDITION]} | {id(r) for r in recent}
        for r in lst:
            if id(r) not in picked:
                continue
            web_videos.append({
                "id": r["id"], "group": r["group"], "cat": r["categoryId"], "bucket": r["bucket"],
                "title": r["title"], "channelId": r["channelId"], "channel": r["channel"],
                "seconds": r["seconds"], "views": r["views"], "likes": r["likes"],
                "published": r["published"], "trend": r["trend"], "measured": r["measured"],
                "prev": r["prev"], "prevViews": r["prevViews"], "isNew": r["isNew"],
                "kw": (r.get("tags") or "").lower()[:160],
            })
    used_cats = sorted({v["cat"] for v in web_videos}, key=lambda c: int(c) if c.isdigit() else 999)

    # 휴대폰에서 빨리 열리도록 지역별로 파일을 나눠요.
    #   web/data/index.js : 공통 정보(수집 시각, 지역, 카테고리 이름)
    #   web/data/kr.js 등 : 그 지역의 영상과 채널
    data_dir = os.path.join(WEB_DIR, "data")
    os.makedirs(data_dir, exist_ok=True)
    index = {
        "collectedAt": collected_at,
        "collectedAtUtc": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "groups": [{"id": GROUP_IDS[g], "name": g} for g in GROUPS],
        "categories": {c: pool["categories"].get(c, c) for c in used_cats},
        "buckets": [b[0] for b in BUCKETS],
        "target": TARGET_PER_CONDITION,
    }
    write_js(os.path.join(data_dir, "index.js"), "window.OUTPICK_INDEX = ", index)
    for group in GROUPS:
        vids = [dict((k, val) for k, val in v.items() if k != "group") for v in web_videos if v["group"] == group]
        chans = {v["channelId"] for v in vids}
        payload = {"videos": vids,
                   "channels": {cid: {"title": c.get("title", ""), "thumb": c.get("thumb", ""), "subs": c.get("subs"),
                                      "subsGain": subs_gain_of(c)}
                                for cid, c in pool["channels"].items() if cid in chans}}
        gid = GROUP_IDS[group]
        write_js(os.path.join(data_dir, f"{gid}.js"),
                 f"window.OUTPICK_GROUPS = window.OUTPICK_GROUPS || {{}}; window.OUTPICK_GROUPS[{json.dumps(gid)}] = ",
                 payload)
    old = os.path.join(WEB_DIR, "data.js")  # 예전 형식 파일은 지워요
    if os.path.exists(old):
        os.remove(old)
    web_path = data_dir
    return csv_path, web_path


def write_js(path, prefix, obj):
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        f.write(prefix)
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")
    os.replace(tmp, path)


def print_report(pool):
    counts = condition_counts(pool)
    print("\n조건별 영상 수 (목표 %d개)" % TARGET_PER_CONDITION)
    short = 0
    for group in GROUPS:
        line = []
        for cat in CATEGORY_IDS:
            name = pool["categories"].get(cat, cat)
            a = counts.get((group, cat, "3~10분"), 0)
            b = counts.get((group, cat, "10분 이상"), 0)
            short += (a < TARGET_PER_CONDITION) + (b < TARGET_PER_CONDITION)
            line.append(f"{name} {a}/{b}")
        print(f"  [{group}] " + ", ".join(line))
    print(f"  (숫자는 3~10분/10분 이상. 아직 목표에 못 미친 조건: {short}개)")


# ---------- 실행 ----------

def reexport():
    """API를 쓰지 않고, 쌓여 있는 데이터에 지금 규칙을 다시 적용해서 화면용 데이터만 새로 만들어요."""
    global TODAY
    pool = load_pool()
    if not pool["videos"]:
        sys.exit("쌓인 데이터가 없어요.")
    last = pool["state"].get("lastRun")
    now = parse_time(last) if last else datetime.now(timezone.utc)
    TODAY = now.strftime("%Y-%m-%d")
    prune_nonlocal(pool)
    save_pool(pool)
    export(pool, now)
    print(f"다시 만들었어요: 영상 {len(pool['videos'])}개 (수집 시각 {last})")


def main():
    if "--reexport" in sys.argv:
        return reexport()
    key = load_api_key()
    global TODAY
    now = datetime.now(timezone.utc)
    TODAY = now.strftime("%Y-%m-%d")
    pool = load_pool()
    if "firstRunDay" not in pool["state"]:
        # 맨 처음 실행한 날은 모든 영상이 새로 들어오니 'NEW' 표시를 하지 않아요
        seen = [v.get("firstSeen") for v in pool["videos"].values() if v.get("firstSeen")]
        pool["state"]["firstRunDay"] = min(seen) if seen else TODAY
    print(f"쌓여 있던 영상: {len(pool['videos'])}개")

    found = {g: set() for g in GROUPS}
    try:
        update_category_names(pool, key)
        print("\n[1/5] 인기 목록 받는 중")
        collect_charts(key, found)
        print("\n[2/5] 새 영상 검색 중")
        next_pages = collect_search(pool, key, found, now)
        print("\n[3/5] 조회수·채널 정보 갱신하고 현지 영상만 남기는 중")
        refresh_videos(pool, key, found, now)
        refresh_channels(pool, key)
        prune_nonlocal(pool)
        print("\n[4/5] 현지 채널의 최근 영상 받는 중")
        found_uploads = {g: set() for g in GROUPS}
        collect_channel_uploads(pool, key, found_uploads, now)
        refresh_videos(pool, key, found_uploads, now, include_pool=False, min_views=MIN_VIEWS_UPLOADS)
        print("\n[5/5] 아직 모자란 조건 추가 검색 중")
        found_more = {g: set() for g in GROUPS}
        topup_search(pool, key, now, next_pages, found_more)
        if any(found_more.values()):
            refresh_videos(pool, key, found_more, now, include_pool=False)
            refresh_channels(pool, key, only_missing=True)
        prune_nonlocal(pool)
    except QuotaExceeded as e:
        print(f"\n오늘 할당량을 다 썼어요({e}). 지금까지 모은 것만 저장할게요.")
        pool["state"]["searchUsed"] = SEARCH_DAILY_LIMIT
        prune_nonlocal(pool)

    if not pool["videos"]:
        sys.exit("\n저장할 영상이 없어요. API 키와 인터넷 연결을 확인해 주세요.")

    pool["state"]["lastRun"] = now.strftime("%Y-%m-%dT%H:%M:%SZ")
    save_pool(pool)
    csv_path, web_path = export(pool, now)
    print_report(pool)
    print(f"\n완료! 쌓인 영상 {len(pool['videos'])}개, 채널 {len(pool['channels'])}개")
    print(f"  오늘 쓴 검색: {pool['state'].get('searchUsed', 0)}번 / 하루 {SEARCH_DAILY_LIMIT}번")
    print(f"  이번에 쓴 일반 할당량: 약 {usage['units']}유닛 / 하루 10,000유닛")
    if csv_path:
        print(f"  엑셀 파일: {csv_path}")
    print(f"  웹 화면: web 폴더의 index.html을 열어 보세요.")


if __name__ == "__main__":
    main()
