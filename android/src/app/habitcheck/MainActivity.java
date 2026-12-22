package app.habitcheck;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Collections;

/** 앱 안에 담은 화면(assets/www)을 WebView 로 연다. 밖으로 나가는 통신은 없다. */
public final class MainActivity extends Activity {
    /** 안드로이드가 앱 안 파일용으로 비워 둔 주소. 바꾸면 저장된 기록이 안 보이게 되니 바꾸지 말 것 */
    private static final String HOST = "appassets.androidplatform.net";
    private static final int PICK = 1;
    private static final int SHOOT = 2;
    private static final int SAVE = 3;

    private WebView web;
    private ValueCallback<Uri[]> picking;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.bg));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());
        web.addJavascriptInterface(new Bridge(), "HabitAndroid");
        setContentView(web);
        if (state == null || web.restoreState(state) == null) web.loadUrl("https://" + HOST + "/index.html");
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    /** 열린 시트 → 홈이 아닌 탭 → 앱 나가기 순서. 앞의 둘은 화면(native/back.ts)이 처리한다 */
    @Override public void onBackPressed() {
        web.evaluateJavascript("window.habitBack ? window.habitBack() : false", r -> {
            if (!"true".equals(r)) moveTaskToBack(true);
        });
    }

    private final class Client extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            String path = u.getPath() == null || "/".equals(u.getPath()) ? "/index.html" : u.getPath();
            try {
                InputStream in = getAssets().open("www" + path);
                String mime = mime(path);
                boolean text = mime.startsWith("text/") || mime.endsWith("json") || mime.endsWith("xml");
                return new WebResourceResponse(mime, text ? "utf-8" : null, in);
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.emptyMap(), null);
            }
        }

        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (HOST.equals(u.getHost())) return false;
            if ("https".equals(u.getScheme()) || "http".equals(u.getScheme())) {
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException ignored) { }
            }
            return true;
        }
    }

    private static String mime(String p) {
        String e = p.substring(p.lastIndexOf('.') + 1);
        switch (e) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "svg": return "image/svg+xml";
            case "png": return "image/png";
            case "woff2": return "font/woff2";
            case "webmanifest": case "json": return "application/json";
            default: return "application/octet-stream";
        }
    }

    // ---------- 사진 · 백업 파일 고르기 ----------

    private final class Chrome extends WebChromeClient {
        @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
            if (picking != null) picking.onReceiveValue(null);
            picking = cb;
            try {
                if (p.isCaptureEnabled()) startActivityForResult(camera(), SHOOT);
                else startActivityForResult(isImage(p) ? album() : zip(), PICK);
            } catch (ActivityNotFoundException | IOException e) {
                give(null);
            }
            return true;
        }
    }

    private static boolean isImage(WebChromeClient.FileChooserParams p) {
        String[] t = p.getAcceptTypes();
        return t != null && t.length > 0 && t[0].startsWith("image/");
    }

    private Intent album() {
        if (Build.VERSION.SDK_INT >= 33) return new Intent(MediaStore.ACTION_PICK_IMAGES).setType("image/*");
        return new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*");
    }

    private static Intent zip() {
        // 파일 앱마다 zip 을 부르는 이름이 달라 셋을 다 받는다. 맞는 백업인지는 화면이 확인한다
        return new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
            .putExtra(Intent.EXTRA_MIME_TYPES, new String[] {"application/zip", "application/x-zip-compressed", "application/octet-stream"});
    }

    private Intent camera() throws IOException {
        new FileOutputStream(ShotProvider.file(this)).close(); // 앞서 찍은 사진이 남지 않게 비운다
        Intent i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, ShotProvider.SHOT);
        i.setClipData(ClipData.newRawUri("", ShotProvider.SHOT));
        return i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
    }

    private void give(Uri uri) {
        if (picking != null) picking.onReceiveValue(uri == null ? null : new Uri[] {uri});
        picking = null;
    }

    @Override protected void onActivityResult(int req, int result, Intent data) {
        boolean ok = result == RESULT_OK;
        if (req == PICK) give(ok && data != null ? data.getData() : null);
        else if (req == SHOOT) give(ok && ShotProvider.file(this).length() > 0 ? ShotProvider.SHOT : null);
        else if (req == SAVE) {
            if (!ok || data == null || data.getData() == null) saved("cancelled");
            else {
                Uri to = data.getData();
                new Thread(() -> {
                    String r = copy(to) ? "saved" : "failed";
                    runOnUiThread(() -> saved(r));
                }).start();
            }
        }
    }

    // ---------- 백업 내보내기 ----------

    private File outbox() {
        return new File(getCacheDir(), "backup.zip");
    }

    private boolean copy(Uri to) {
        try (InputStream in = new FileInputStream(outbox()); OutputStream out = getContentResolver().openOutputStream(to, "wt")) {
            byte[] b = new byte[65536];
            for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
            return true;
        } catch (IOException | RuntimeException e) {
            return false;
        } finally {
            outbox().delete();
        }
    }

    private void saved(String result) {
        outbox().delete();
        web.evaluateJavascript("window.habitSaved && window.habitSaved('" + result + "')", null);
    }

    /** 화면(native/saveFile.ts)이 부른다. 큰 파일도 되게 나눠서 받는다 */
    private final class Bridge {
        @JavascriptInterface public boolean write(String base64, boolean first) {
            try (FileOutputStream out = new FileOutputStream(outbox(), !first)) {
                out.write(Base64.decode(base64, Base64.DEFAULT));
                return true;
            } catch (IOException | IllegalArgumentException e) {
                return false;
            }
        }

        @JavascriptInterface public void save(String name) {
            runOnUiThread(() -> {
                try {
                    startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                        .setType("application/zip").putExtra(Intent.EXTRA_TITLE, name), SAVE);
                } catch (ActivityNotFoundException e) {
                    saved("failed");
                }
            });
        }
    }
}
