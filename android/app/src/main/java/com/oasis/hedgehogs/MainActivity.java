package com.oasis.hedgehogs;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Color;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;

public class MainActivity extends Activity {

    private WebView web;

    // زر الرجوع: يقفل النافذة، أو يرجع للرئيسية، أو يخرج من اللعبة
    private static final String BACK_SCRIPT =
        "(function(){" +
        "var m=document.getElementById('modalBackdrop');" +
        "if(m&&m.classList.contains('show')){" +
        "if(m.dataset.dismissible==='true')m.classList.remove('show');return true;}" +
        "var g=document.getElementById('game');" +
        "if(g&&g.classList.contains('active')){document.getElementById('homeBtn').click();return true;}" +
        "return false;})()";

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);                 // حفظ التقدم
        s.setAllowFileAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false); // الأصوات
        s.setTextZoom(100);                           // تكبير خط الجوال ما يخرب التصميم
        web.setWebViewClient(new WebViewClient());

        // مساحة لشريط الحالة وأزرار التنقل
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#F7F0E3"));
        root.addView(web);
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                Insets bars = insets.getInsets(
                    WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            } else {
                view.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                    insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            }
            return insets;
        });
        setContentView(root);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }

        web.loadUrl("file:///android_asset/index.html");
    }

    private void handleBack() {
        web.evaluateJavascript(BACK_SCRIPT, handled -> {
            if (!"true".equals(handled)) moveTaskToBack(true);
        });
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        handleBack();
    }

    @Override
    protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
