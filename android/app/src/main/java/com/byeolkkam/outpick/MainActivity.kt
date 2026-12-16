package com.byeolkkam.outpick

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat

/**
 * 아웃픽 안드로이드 앱
 * - 화면은 GitHub Pages에 올린 웹 화면을 그대로 불러와요. (화면을 고치면 스토어에 다시 올리지 않아도 반영돼요)
 * - 유튜브 영상·채널 링크는 유튜브 앱(없으면 브라우저)으로 열어요.
 * - 공유 버튼은 안드로이드 공유창을, 상단·하단 바 색은 화면 모드(밝게/어둡게)를 따라가요.
 */
class MainActivity : AppCompatActivity() {

    companion object {
        private const val HOME = "https://fo3369-ux.github.io/outpick/"
        private const val HOST = "fo3369-ux.github.io"
        private const val PATH = "/outpick"
        private const val OFFLINE = "file:///android_asset/offline.html"
    }

    private lateinit var root: View
    private lateinit var web: WebView
    private lateinit var backCallback: OnBackPressedCallback

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        setContentView(R.layout.activity_main)
        root = findViewById(R.id.root)
        web = findViewById(R.id.web)

        // 상단 상태 바와 하단 내비게이션 바에 화면이 가려지지 않게 여백을 줘요
        ViewCompat.setOnApplyWindowInsetsListener(root) { v, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            val ime = insets.getInsets(WindowInsetsCompat.Type.ime())   // 키보드가 올라오면 그만큼 화면을 올려요
            v.setPadding(bars.left, bars.top, bars.right, maxOf(bars.bottom, ime.bottom))
            WindowInsetsCompat.CONSUMED
        }
        val night = (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES
        applyBars(if (night) Color.parseColor("#23282A") else Color.parseColor("#ECEDEA"), night)

        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true   // 찜·설정 같은 기기 저장(localStorage)
            userAgentString = "$userAgentString OutPickApp/1"
        }
        web.addJavascriptInterface(Bridge(), "OutPickNative")
        web.webChromeClient = WebChromeClient()
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val uri = request.url
                if (uri.scheme == "file") return false
                if (uri.host == HOST && (uri.path ?: "").startsWith(PATH)) return false
                openOutside(uri)
                return true
            }

            override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                // 인터넷이 끊겨서 첫 화면을 못 불러오면 안내 화면을 보여줘요
                if (request.isForMainFrame) view.loadUrl(OFFLINE)
            }
        }

        // 뒤로 가기: 설정 창이 열려 있으면 닫고, 아니면 앱을 닫아요
        backCallback = object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                web.evaluateJavascript("(window.outpickBack && window.outpickBack()) || false") { handled ->
                    if (handled != "true") {
                        if (web.canGoBack() && web.url?.startsWith("file:") != true) {
                            web.goBack()
                        } else {
                            isEnabled = false
                            onBackPressedDispatcher.onBackPressed()
                        }
                    }
                }
            }
        }
        onBackPressedDispatcher.addCallback(this, backCallback)

        if (savedInstanceState == null || web.restoreState(savedInstanceState) == null) {
            web.loadUrl(HOME)
        }
    }

    private fun openOutside(uri: Uri) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE))
        } catch (e: ActivityNotFoundException) {
            // 열 수 있는 앱이 없으면 아무것도 하지 않아요
        }
    }

    private fun applyBars(color: Int, dark: Boolean) {
        root.setBackgroundColor(color)
        window.decorView.setBackgroundColor(color)
        WindowCompat.getInsetsController(window, window.decorView).apply {
            isAppearanceLightStatusBars = !dark
            isAppearanceLightNavigationBars = !dark
        }
    }

    /** 웹 화면에서 window.OutPickNative.xxx() 로 부르는 기능 */
    inner class Bridge {
        @JavascriptInterface
        fun share(title: String, text: String) {
            runOnUiThread {
                val send = Intent(Intent.ACTION_SEND).apply {
                    type = "text/plain"
                    putExtra(Intent.EXTRA_SUBJECT, title)
                    putExtra(Intent.EXTRA_TEXT, text)
                }
                startActivity(Intent.createChooser(send, null))
            }
        }

        @JavascriptInterface
        fun setBars(color: String, dark: Boolean) {
            runOnUiThread {
                try { applyBars(Color.parseColor(color), dark) } catch (e: IllegalArgumentException) { }
            }
        }

        @JavascriptInterface
        fun reload() {
            runOnUiThread { web.loadUrl(HOME) }
        }
    }

    override fun onResume() {
        super.onResume()
        web.onResume()
        backCallback.isEnabled = true
    }

    override fun onPause() {
        web.onPause()
        super.onPause()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        web.saveState(outState)
        super.onSaveInstanceState(outState)
    }
}
