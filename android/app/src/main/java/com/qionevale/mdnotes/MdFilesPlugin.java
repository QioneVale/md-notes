package com.qionevale.mdnotes;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.DocumentsContract;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

import java.util.concurrent.atomic.AtomicBoolean;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * 文件操作：
 *  pickFolder   选文件夹（SAF，持久授权）
 *  listFolder   列出文件夹里的文件
 *  pickFile     选单个文件打开
 *  readFile     读文本
 *  writeFile    原地覆写
 *  createDoc    文件夹下新建
 *  renameDoc    改名
 *  deleteDoc    删除
 *  saveAs       另存为新文件
 *  printHtml    渲染后调系统打印（可存 PDF）
 *  nameOf       由 uri 取文件名
 */
@CapacitorPlugin(name = "MdFiles")
public class MdFilesPlugin extends Plugin {

    private String pendingText = null;
    private static WebView printHolder = null;

    /* ---------------- 选文件夹 ---------------- */
    @PluginMethod
    public void pickFolder(PluginCall call) {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION
                | Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        startActivityForResult(call, i, "folderPicked");
    }

    @ActivityCallback
    private void folderPicked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null
                || result.getData().getData() == null) {
            call.reject("cancel");
            return;
        }
        Uri uri = result.getData().getData();
        try {
            getContext().getContentResolver().takePersistableUriPermission(uri,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        } catch (Exception ignored) { }

        JSObject ret = new JSObject();
        ret.put("uri", uri.toString());
        ret.put("name", folderName(uri));
        call.resolve(ret);
    }

    private String folderName(Uri uri) {
        String id = "";
        try { id = DocumentsContract.getTreeDocumentId(uri); } catch (Exception ignored) { }
        int p = id.lastIndexOf(':');
        if (p >= 0 && p < id.length() - 1) return id.substring(p + 1);
        if (p < 0 && !id.isEmpty()) return id;
        return "文件夹";
    }

    /* ---------------- 列目录 ---------------- */
    @PluginMethod
    public void listFolder(PluginCall call) {
        String uriStr = call.getString("uri");
        if (uriStr == null) { call.reject("缺少 uri"); return; }
        Uri tree = Uri.parse(uriStr);
        JSArray arr = new JSArray();
        ContentResolver cr = getContext().getContentResolver();
        try {
            String treeId = DocumentsContract.getTreeDocumentId(tree);
            Uri children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, treeId);
            String[] cols = {
                    DocumentsContract.Document.COLUMN_DOCUMENT_ID,
                    DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                    DocumentsContract.Document.COLUMN_MIME_TYPE,
                    DocumentsContract.Document.COLUMN_SIZE,
                    DocumentsContract.Document.COLUMN_LAST_MODIFIED
            };
            Cursor c = cr.query(children, cols, null, null, null);
            if (c != null) {
                while (c.moveToNext()) {
                    String mime = c.getString(2);
                    if (DocumentsContract.Document.MIME_TYPE_DIR.equals(mime)) continue;
                    String name = c.getString(1);
                    if (!isTextName(name, mime)) continue;
                    JSObject o = new JSObject();
                    o.put("docId", c.getString(0));
                    o.put("name", name == null ? "" : name);
                    o.put("mime", mime == null ? "" : mime);
                    o.put("size", c.isNull(3) ? 0 : c.getLong(3));
                    o.put("mtime", c.isNull(4) ? 0 : c.getLong(4));
                    o.put("uri", DocumentsContract.buildDocumentUriUsingTree(tree, c.getString(0)).toString());
                    arr.put(o);
                }
                c.close();
            }
            JSObject ret = new JSObject();
            ret.put("files", arr);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("读不到这个文件夹：" + e.getMessage());
        }
    }

    private boolean isTextName(String name, String mime) {
        if (name == null) return false;
        String n = name.toLowerCase();
        if (n.endsWith(".md") || n.endsWith(".markdown") || n.endsWith(".mdown")
                || n.endsWith(".txt") || n.endsWith(".text")) return true;
        return "text/markdown".equals(mime) || "text/x-markdown".equals(mime);
    }

    /* ---------------- 选单个文件 ---------------- */
    @PluginMethod
    public void pickFile(PluginCall call) {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("*/*");
        i.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"text/markdown", "text/x-markdown", "text/plain"});
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION
                | Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        startActivityForResult(call, i, "filePicked");
    }

    @ActivityCallback
    private void filePicked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null
                || result.getData().getData() == null) {
            call.reject("cancel");
            return;
        }
        Uri uri = result.getData().getData();
        try {
            getContext().getContentResolver().takePersistableUriPermission(uri,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        } catch (Exception ignored) { }
        JSObject ret = new JSObject();
        ret.put("uri", uri.toString());
        ret.put("name", nameOf(uri));
        call.resolve(ret);
    }

    @PluginMethod
    public void nameOf(PluginCall call) {
        String uriStr = call.getString("uri");
        JSObject ret = new JSObject();
        ret.put("name", uriStr == null ? "" : nameOf(Uri.parse(uriStr)));
        call.resolve(ret);
    }

    private String nameOf(Uri uri) {
        String name = null;
        try (Cursor c = getContext().getContentResolver()
                .query(uri, new String[]{DocumentsContract.Document.COLUMN_DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst()) name = c.getString(0);
        } catch (Exception ignored) { }
        if (name != null && !name.isEmpty()) return name;
        String p = uri.getLastPathSegment();
        if (p == null) return "未命名.md";
        int s = p.lastIndexOf('/');
        return s >= 0 ? p.substring(s + 1) : p;
    }

    /* ---------------- 读 ---------------- */
    @PluginMethod
    public void readFile(PluginCall call) {
        String uriStr = call.getString("uri");
        if (uriStr == null) { call.reject("缺少 uri"); return; }
        try {
            InputStream in = getContext().getContentResolver().openInputStream(Uri.parse(uriStr));
            if (in == null) throw new Exception("文件不存在或没有权限");
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
            in.close();
            JSObject ret = new JSObject();
            ret.put("text", bo.toString("UTF-8"));
            ret.put("name", nameOf(Uri.parse(uriStr)));
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("打开失败：" + e.getMessage());
        }
    }

    /* ---------------- 写 ---------------- */
    @PluginMethod
    public void writeFile(PluginCall call) {
        String uriStr = call.getString("uri");
        String text = call.getString("text", "");
        if (uriStr == null) { call.reject("缺少 uri"); return; }
        try {
            write(Uri.parse(uriStr), text);
            JSObject ret = new JSObject();
            ret.put("ok", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("保存失败：" + e.getMessage());
        }
    }

    private void write(Uri uri, String text) throws Exception {
        ContentResolver cr = getContext().getContentResolver();
        OutputStream os;
        try {
            os = cr.openOutputStream(uri, "wt");
        } catch (Exception e) {
            os = cr.openOutputStream(uri, "w");
        }
        if (os == null) throw new Exception("无法写入");
        os.write((text == null ? "" : text).getBytes(StandardCharsets.UTF_8));
        os.flush();
        os.close();
    }

    /* ---------------- 新建 ---------------- */
    @PluginMethod
    public void createDoc(PluginCall call) {
        String treeStr = call.getString("treeUri");
        String name = call.getString("name", "未命名.md");
        if (treeStr == null) { call.reject("需要先授权文件夹"); return; }
        Uri tree = Uri.parse(treeStr);
        try {
            String treeId = DocumentsContract.getTreeDocumentId(tree);
            Uri parent = DocumentsContract.buildDocumentUriUsingTree(tree, treeId);
            Uri created = DocumentsContract.createDocument(getContext().getContentResolver(),
                    parent, "text/markdown", name);
            if (created == null) throw new Exception("创建失败，可能同名文件已存在");
            JSObject ret = new JSObject();
            ret.put("uri", created.toString());
            ret.put("name", name);
            ret.put("docId", DocumentsContract.getDocumentId(created));
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("新建失败：" + e.getMessage());
        }
    }

    /* ---------------- 改名 / 删除 ---------------- */
    @PluginMethod
    public void renameDoc(PluginCall call) {
        String treeStr = call.getString("treeUri");
        String docId = call.getString("docId");
        String newName = call.getString("name");
        if (treeStr == null || docId == null || newName == null) { call.reject("参数不全"); return; }
        try {
            Uri tree = Uri.parse(treeStr);
            Uri doc = DocumentsContract.buildDocumentUriUsingTree(tree, docId);
            Uri renamed = DocumentsContract.renameDocument(getContext().getContentResolver(), doc, newName);
            JSObject ret = new JSObject();
            ret.put("ok", renamed != null);
            if (renamed != null) ret.put("uri", renamed.toString());
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("改名失败：" + e.getMessage());
        }
    }

    @PluginMethod
    public void deleteDoc(PluginCall call) {
        String treeStr = call.getString("treeUri");
        String docId = call.getString("docId");
        if (treeStr == null || docId == null) { call.reject("参数不全"); return; }
        try {
            Uri tree = Uri.parse(treeStr);
            Uri doc = DocumentsContract.buildDocumentUriUsingTree(tree, docId);
            boolean ok = DocumentsContract.deleteDocument(getContext().getContentResolver(), doc);
            JSObject ret = new JSObject();
            ret.put("ok", ok);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("删除失败：" + e.getMessage());
        }
    }

    /* ---------------- 另存为 ---------------- */
    @PluginMethod
    public void saveAs(PluginCall call) {
        String filename = call.getString("filename", "未命名.md");
        String mime = call.getString("mime", "text/markdown");
        pendingText = call.getString("text", "");
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType(mime);
        i.putExtra(Intent.EXTRA_TITLE, filename);
        startActivityForResult(call, i, "fileCreated");
    }

    @ActivityCallback
    private void fileCreated(PluginCall call, ActivityResult result) {
        String text = pendingText;
        pendingText = null;
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null
                || result.getData().getData() == null) {
            call.reject("cancel");
            return;
        }
        Uri uri = result.getData().getData();
        try {
            write(uri, text);
            JSObject ret = new JSObject();
            ret.put("uri", uri.toString());
            ret.put("name", nameOf(uri));
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("写不进去：" + e.getMessage());
        }
    }

    /* ---------------- 打印 / 存 PDF ---------------- */
    @PluginMethod
    public void printHtml(PluginCall call) {
        final String html = call.getString("html", "");
        final String name = call.getString("name", "笔记");
        getActivity().runOnUiThread(() -> {
            try {
                WebView wv = new WebView(getActivity());
                wv.getSettings().setJavaScriptEnabled(false);
                wv.getSettings().setAllowFileAccess(false);
                printHolder = wv;

                final AtomicBoolean fired = new AtomicBoolean(false);
                final Runnable go = () -> {
                    if (!fired.compareAndSet(false, true)) return;
                    try {
                        PrintManager pm = (PrintManager) getActivity()
                                .getSystemService(Context.PRINT_SERVICE);
                        PrintDocumentAdapter ad = wv.createPrintDocumentAdapter(name);
                        PrintAttributes attrs = new PrintAttributes.Builder()
                                .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                                .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
                                .build();
                        pm.print(name, ad, attrs);
                        call.resolve();
                    } catch (Exception e) {
                        call.reject("调起打印失败：" + e.getMessage());
                    }
                };

                wv.setWebViewClient(new WebViewClient() {
                    @Override
                    public void onPageFinished(WebView v, String url) {
                        // 给排版留一点时间，避免打印出半截页面
                        v.postDelayed(go, 350);
                    }
                });
                wv.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
                // 兜底：某些机型 onPageFinished 不回调
                new Handler(Looper.getMainLooper()).postDelayed(go, 3000);
            } catch (Exception e) {
                call.reject("打印失败：" + e.getMessage());
            }
        });
    }
}
