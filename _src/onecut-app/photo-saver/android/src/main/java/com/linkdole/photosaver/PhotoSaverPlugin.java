package com.linkdole.photosaver;

import android.Manifest;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;

/** 사진 앱에 추가만 한다. 사진첩을 읽는 권한은 요청하지 않는다. */
@CapacitorPlugin(name = "PhotoSaver", permissions = @Permission(alias = "write", strings = { Manifest.permission.WRITE_EXTERNAL_STORAGE }))
public class PhotoSaverPlugin extends Plugin {

    private static final String FOLDER = "OneCut";

    @PluginMethod
    public void save(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q && getPermissionState("write") != PermissionState.GRANTED) {
            requestPermissionForAlias("write", call, "afterPermission");
            return;
        }
        write(call);
    }

    @PermissionCallback
    private void afterPermission(PluginCall call) {
        if (getPermissionState("write") == PermissionState.GRANTED) write(call);
        else call.reject("denied", "DENIED");
    }

    private void write(PluginCall call) {
        String text = call.getString("data");
        if (text == null) {
            call.reject("no data", "BAD_DATA");
            return;
        }
        String name = call.getString("name", "photo.jpg");
        try {
            byte[] bytes = Base64.decode(text, Base64.DEFAULT);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) insert(bytes, name);
            else legacy(bytes, name);
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage(), "FAILED", e);
        }
    }

    private void insert(byte[] bytes, String name) throws IOException {
        ContentResolver resolver = getContext().getContentResolver();
        ContentValues v = new ContentValues();
        v.put(MediaStore.Images.Media.DISPLAY_NAME, name);
        v.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
        v.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/" + FOLDER);
        v.put(MediaStore.Images.Media.IS_PENDING, 1);
        Uri uri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
        if (uri == null) throw new IOException("insert failed");
        try (OutputStream out = resolver.openOutputStream(uri)) {
            if (out == null) throw new IOException("open failed");
            out.write(bytes);
        } catch (IOException e) {
            resolver.delete(uri, null, null);
            throw e;
        }
        v.clear();
        v.put(MediaStore.Images.Media.IS_PENDING, 0);
        resolver.update(uri, v, null, null);
    }

    private void legacy(byte[] bytes, String name) throws IOException {
        File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES), FOLDER);
        if (!dir.exists() && !dir.mkdirs()) throw new IOException("mkdir failed");
        File file = new File(dir, System.currentTimeMillis() + "_" + name);
        try (FileOutputStream out = new FileOutputStream(file)) {
            out.write(bytes);
        }
        MediaScannerConnection.scanFile(getContext(), new String[] { file.getPath() }, new String[] { "image/jpeg" }, null);
    }
}
