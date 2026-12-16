# OutPick 안드로이드 앱 (Kotlin WebView)

이 폴더에는 Android Studio 프로젝트에 넣을 파일만 들어 있어요. 빌드 설정(Gradle)과 서명 키는 PC의 Android Studio 프로젝트(`D:\AI-project\App\Outpick\android`)에 있고, 키는 저장소에 올리지 않아요.

- `app/src/main/java/com/byeolkkam/outpick/MainActivity.kt`: 웹 화면(https://fo3369-ux.github.io/outpick/)을 불러오는 화면
- `app/src/main/AndroidManifest.xml`: 인터넷 권한, 아이콘, 시작 화면
- `app/src/main/res/`: 아이콘(초록 출구 표지판), 색, 테마
- `app/src/main/assets/offline.html`: 인터넷이 끊겼을 때 보이는 안내 화면 (7개 언어)

패키지 이름: `com.byeolkkam.outpick`, minSdk 26
