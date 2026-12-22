package app.habitcheck;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/** 카메라로 찍은 사진 한 장(cache/shot.jpg)만 주고받는다. */
public final class ShotProvider extends ContentProvider {
    static final Uri SHOT = Uri.parse("content://app.habitcheck.shot/shot.jpg");

    static File file(Context c) {
        return new File(c.getCacheDir(), "shot.jpg");
    }

    private void check(Uri uri) {
        if (!SHOT.equals(uri)) throw new IllegalArgumentException("unknown uri");
    }

    @Override public boolean onCreate() { return true; }

    @Override public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        check(uri);
        return ParcelFileDescriptor.open(file(getContext()), ParcelFileDescriptor.parseMode(mode));
    }

    @Override public String getType(Uri uri) { return "image/jpeg"; }

    @Override public Cursor query(Uri uri, String[] p, String s, String[] a, String o) {
        check(uri);
        MatrixCursor c = new MatrixCursor(new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
        c.addRow(new Object[] {"shot.jpg", file(getContext()).length()});
        return c;
    }

    @Override public Uri insert(Uri uri, ContentValues v) { throw new UnsupportedOperationException(); }
    @Override public int delete(Uri uri, String s, String[] a) { throw new UnsupportedOperationException(); }
    @Override public int update(Uri uri, ContentValues v, String s, String[] a) { throw new UnsupportedOperationException(); }
}
