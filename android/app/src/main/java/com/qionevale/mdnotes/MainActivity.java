package com.qionevale.mdnotes;

import android.os.Bundle;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(MdFilesPlugin.class);
        super.onCreate(savedInstanceState);
    }

    /** 返回键先交给页面：关弹层 / 回列表 / 退出 */
    @Override
    public void onBackPressed() {
        WebView wv = bridge == null ? null : bridge.getWebView();
        if (wv == null) {
            super.onBackPressed();
            return;
        }
        wv.evaluateJavascript(
                "(function(){try{return window.__onBack?String(window.__onBack()):'0'}catch(e){return '0'}})()",
                value -> {
                    if (value == null || !value.contains("1")) {
                        runOnUiThread(() -> MainActivity.super.onBackPressed());
                    }
                });
    }

    /** 切到后台：让页面把草稿和没保存的内容落盘 */
    @Override
    public void onPause() {
        WebView wv = bridge == null ? null : bridge.getWebView();
        if (wv != null) {
            wv.evaluateJavascript("window.__onPause&&window.__onPause()", null);
        }
        super.onPause();
    }

    /** 回到前台：检查文件有没有被别的 App 改过 */
    @Override
    public void onResume() {
        super.onResume();
        WebView wv = bridge == null ? null : bridge.getWebView();
        if (wv != null) {
            wv.postDelayed(() -> wv.evaluateJavascript("window.__onResume&&window.__onResume()", null), 500);
        }
    }
}
