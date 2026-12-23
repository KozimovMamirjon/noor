package uz.noor.ooqi;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.view.Gravity;
import android.graphics.drawable.LayerDrawable;
import android.graphics.drawable.Drawable;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;

/** ooqi telefon qobig'i: ekran — ilova ichidagi sahifa (assets/www), baza — telefonning o'zidagi SQLite (Droid). */
public class MainActivity extends Activity {
    private static final String HOST = "ooqi.local";
    private WebView web;
    private Droid droid;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        droid = new Droid(this);
        droid.setPending(textOf(getIntent()));
        openWeb();
    }

    private void openWeb() {
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#c3c4fb"));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        // telefonda yirik harf tanlangan bo'lsa hurmat qilamiz, lekin joylashuv buzilmasin
        s.setTextZoom(Math.min(130, Math.round(getResources().getConfiguration().fontScale * 100)));
        web.setWebViewClient(new Client());
        web.addJavascriptInterface(droid, "Droid");
        setContentView(web);
        applyBars("#c3c4fb,#c3c4fb,#c3c4fb", "#c3c4fb", false);
        web.loadUrl("https://" + HOST + "/index.html");
    }

    /** Faqat ilova ichidagi fayllar beriladi; internetga umuman chiqilmaydi. */
    private class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            String path = r.getUrl().getPath();
            if (HOST.equals(r.getUrl().getHost()) && path != null && !path.contains("..")) {
                try {
                    return new WebResourceResponse(mime(path), "utf-8", getAssets().open("www" + path));
                } catch (IOException ignored) { }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            return !HOST.equals(r.getUrl().getHost());
        }

        // xotira yetmay sahifa jarayoni o'chirilsa — ilova yopilib qolmasin, qayta ochilsin
        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            if (v == web) {
                ((ViewGroup) v.getParent()).removeView(v);
                v.destroy();
                openWeb();
            }
            return true;
        }
    }

    private static String mime(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "text/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".ttf")) return "font/ttf";
        return "application/octet-stream";
    }

    private static String textOf(Intent i) {
        if (i == null || !Intent.ACTION_PROCESS_TEXT.equals(i.getAction())) return "";
        CharSequence t = i.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT);
        if (t == null) return "";
        String s = t.toString().trim();
        return s.length() > 80 ? s.substring(0, 80) : s;
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        String t = textOf(i);
        if (t.isEmpty()) return;
        // sahifa hali tayyor bo'lmasa, matn navbatda qoladi va sahifa ochilganda olinadi
        droid.setPending(t);
        web.evaluateJavascript("window.ooqiOpen && (function(t){ if (t) window.ooqiOpen(t) })(Droid.pending())", null);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        web.evaluateJavascript("!!(window.ooqiBack && window.ooqiBack())", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
    }

    /** Tizim panellari ekran davomidek ko'rinadi: holat qatori orqasida sahifaning yuqori gradienti turadi. */
    @SuppressWarnings("deprecation")
    private static GradientDrawable strip(String list) {
        String[] t = list.split(",");
        int[] colors = new int[Math.max(2, t.length)]; // gradientga kamida ikkita rang kerak
        for (int i = 0; i < colors.length; i++) colors[i] = Color.parseColor(t[Math.min(i, t.length - 1)]);
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT, colors);
        g.setDither(true);
        return g;
    }

    void applyBars(String top, String bottom, boolean night) {
        // holat qatori ham, pastdagi tizim tugmalari qatori ham shaffof: orqasida sahifa chetining davomi turadi
        GradientDrawable down = strip(bottom);
        LayerDrawable both = new LayerDrawable(new Drawable[] { strip(top), down });
        both.setLayerGravity(1, Gravity.BOTTOM | Gravity.FILL_HORIZONTAL);
        both.setLayerHeight(1, Math.round(160 * getResources().getDisplayMetrics().density));
        getWindow().setBackgroundDrawable(both);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 29) getWindow().setNavigationBarContrastEnforced(false);
        String[] b = bottom.split(",");
        web.setBackgroundColor(Color.parseColor(b[b.length / 2]));
        int light = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        getWindow().getDecorView().setSystemUiVisibility(night ? 0 : light);
    }

    @Override
    protected void onDestroy() {
        droid.close();
        web.destroy();
        super.onDestroy();
    }
}
