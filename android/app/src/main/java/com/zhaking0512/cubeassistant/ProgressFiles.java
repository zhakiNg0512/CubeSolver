package com.zhaking0512.cubeassistant;

import android.content.Intent;
import android.net.Uri;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name = "ProgressFiles")
public class ProgressFiles extends Plugin {
    @PluginMethod
    public void share(PluginCall call) {
        String json = call.getString("json", "");
        if (json.isEmpty() || json.length() > 4000000) {
            call.reject("进度文件大小异常");
            return;
        }
        try {
            File file = new File(getContext().getCacheDir(), call.getBoolean("all", false) ? "cube-backup.json" : "cube-state.json");
            try (FileOutputStream stream = new FileOutputStream(file)) {
                stream.write(json.getBytes(StandardCharsets.UTF_8));
            }
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
            Intent share = new Intent(Intent.ACTION_SEND).setType("application/json")
                .putExtra(Intent.EXTRA_STREAM, uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(Intent.createChooser(share, "分享或保存进度"));
            call.resolve();
        } catch (Exception ex) {
            call.reject("无法打开系统分享", ex);
        }
    }
}