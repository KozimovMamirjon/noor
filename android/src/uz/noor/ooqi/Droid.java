package uz.noor.ooqi;

import android.database.Cursor;
import android.database.sqlite.SQLiteCursor;
import android.database.sqlite.SQLiteDatabase;
import android.speech.tts.TextToSpeech;
import android.util.AtomicFile;
import android.webkit.JavascriptInterface;
import android.widget.Toast;
import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.zip.GZIPInputStream;
import org.json.JSONArray;
import org.json.JSONObject;

/** Sahifadagi window.Droid (mobile/bridge.js shu yerga murojaat qiladi). Metodlar WebView'ning alohida oqimida ishlaydi. */
public class Droid {
    private final MainActivity app;
    private final AtomicFile userFile;
    private volatile int progress = 0; // 0..100, xato bo'lsa -1
    private volatile SQLiteDatabase db;
    private volatile boolean closed = false;
    private String pending = "";
    private TextToSpeech tts;
    private volatile int ttsState = 0; // 0 — ochilmoqda, 1 — tayyor, -1 — yo'q
    private String[] waiting; // ovoz tayyor bo'lishini kutayotgan so'z

    Droid(MainActivity app) {
        this.app = app;
        this.userFile = new AtomicFile(new File(app.getFilesDir(), "user.json"));
        new Thread(this::prepare, "ooqi-db").start();
        tts = new TextToSpeech(app, st -> {
            synchronized (this) {
                ttsState = st == TextToSpeech.SUCCESS ? 1 : -1;
                if (waiting != null) { String[] w = waiting; waiting = null; speak(w[0], w[1]); }
            }
        });
    }

    /** Birinchi ochilishda (yoki yangi versiyada) bazani ilovadan telefonga yoyadi. */
    private void prepare() {
        File dir = app.getNoBackupFilesDir(), tmp = new File(dir, "ooqi.tmp");
        try {
            JSONObject info = new JSONObject(new String(readAll(app.getAssets().open("ooqi.json")), StandardCharsets.UTF_8));
            long size = info.getLong("size");
            File file = new File(dir, "ooqi-" + info.getString("version") + ".db");
            if (file.length() != size) {
                File[] old = dir.listFiles((d, n) -> n.startsWith("ooqi"));
                if (old != null) for (File f : old) f.delete();
                try (InputStream in = new GZIPInputStream(new BufferedInputStream(app.getAssets().open("ooqi.pack"), 1 << 16), 1 << 16);
                     FileOutputStream out = new FileOutputStream(tmp)) {
                    byte[] buf = new byte[1 << 17];
                    long done = 0;
                    for (int n; (n = in.read(buf)) > 0; ) {
                        out.write(buf, 0, n);
                        done += n;
                        progress = (int) Math.min(99, done * 100 / size);
                    }
                    out.getFD().sync();
                }
                if (tmp.length() != size || !tmp.renameTo(file)) throw new IOException("baza to'liq yozilmadi");
            }
            SQLiteDatabase d = SQLiteDatabase.openDatabase(file.getPath(), null, SQLiteDatabase.OPEN_READONLY | SQLiteDatabase.NO_LOCALIZED_COLLATORS);
            if (closed) { d.close(); return; }
            db = d;
            progress = 100;
        } catch (Exception e) {
            tmp.delete();
            progress = -1;
        }
    }

    private static byte[] readAll(InputStream in) throws IOException {
        try (InputStream i = in) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[8192];
            for (int n; (n = i.read(b)) > 0; ) o.write(b, 0, n);
            return o.toByteArray();
        }
    }

    @JavascriptInterface public int progress() { return progress; }
    @JavascriptInterface public boolean ready() { return db != null; }

    @JavascriptInterface
    public String query(String sql, String args) {
        try {
            JSONArray a = new JSONArray(args);
            // rawQuery hamma qiymatni matn qilib bog'laydi; sonlar son bo'lib qolishi uchun o'zimiz bog'laymiz
            SQLiteDatabase.CursorFactory bind = (d, driver, table, q) -> {
                for (int i = 0; i < a.length(); i++) {
                    Object v = a.opt(i);
                    if (v instanceof Number) q.bindLong(i + 1, ((Number) v).longValue());
                    else q.bindString(i + 1, String.valueOf(v));
                }
                return new SQLiteCursor(driver, table, q);
            };
            StringBuilder out = new StringBuilder(4096);
            try (Cursor c = db.rawQueryWithFactory(bind, sql, null, "")) {
                out.append("{\"cols\":").append(new JSONArray(c.getColumnNames())).append(",\"rows\":[");
                int n = c.getColumnCount();
                boolean first = true;
                while (c.moveToNext()) {
                    out.append(first ? "[" : ",[");
                    first = false;
                    for (int i = 0; i < n; i++) {
                        if (i > 0) out.append(',');
                        switch (c.getType(i)) {
                            case Cursor.FIELD_TYPE_NULL: out.append("null"); break;
                            case Cursor.FIELD_TYPE_INTEGER: out.append(c.getLong(i)); break;
                            case Cursor.FIELD_TYPE_FLOAT: out.append(c.getDouble(i)); break;
                            default: out.append(JSONObject.quote(c.getString(i)));
                        }
                    }
                    out.append(']');
                }
            }
            return out.append("]}").toString();
        } catch (Exception e) {
            return "{\"error\":" + JSONObject.quote(String.valueOf(e.getMessage())) + "}";
        }
    }

    @JavascriptInterface
    public synchronized String loadUser() {
        try { return new String(userFile.readFully(), StandardCharsets.UTF_8); } catch (IOException e) { return ""; }
    }

    @JavascriptInterface
    public synchronized void saveUser(String json) {
        FileOutputStream o = null;
        try {
            o = userFile.startWrite();
            o.write(json.getBytes(StandardCharsets.UTF_8));
            userFile.finishWrite(o);
        } catch (IOException e) {
            if (o != null) userFile.failWrite(o);
        }
    }

    @JavascriptInterface
    public synchronized void speak(String text, String lang) {
        if (ttsState == 0) { waiting = new String[] { text, lang }; return; }
        int ok = ttsState < 0 ? TextToSpeech.LANG_NOT_SUPPORTED : tts.setLanguage(Locale.forLanguageTag(lang));
        if (ok < 0) {
            app.runOnUiThread(() -> Toast.makeText(app, "Telefonda bu tilning ovozi yo'q. Sozlamalar → Matnni nutqqa aylantirish bo'limidan ovozni o'rnating.", Toast.LENGTH_LONG).show());
            return;
        }
        tts.setSpeechRate(0.92f);
        tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "ooqi");
    }

    @JavascriptInterface public void bars(String top, String bottom, boolean night) { app.runOnUiThread(() -> app.applyBars(top, bottom, night)); }

    synchronized void setPending(String t) { pending = t; }
    @JavascriptInterface public synchronized String pending() { String t = pending; pending = ""; return t; }

    void close() {
        closed = true;
        if (tts != null) tts.shutdown();
        if (db != null) db.close();
    }
}
