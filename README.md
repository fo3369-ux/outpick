# OutPick (아웃픽) · 개발용

내 알고리즘 밖의 인기 유튜브 영상을 지역 · 카테고리 · 길이별로 보여주는 앱의 프로토타입이에요.

- `collect.py` : 유튜브 API로 인기 영상을 모아 매일 쌓는 수집기
- `web/index.html` : 결과 화면
- `.github/workflows/collect.yml` : GitHub에서 매일 자동으로 수집하고 화면을 올리는 설정
- `run_collect.bat` : 내 컴퓨터에서 직접 돌릴 때 쓰는 실행 파일

데이터 출처: YouTube Data API
