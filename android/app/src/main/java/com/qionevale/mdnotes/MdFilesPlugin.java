package com.qionevale.mdnotes;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.DocumentsContract;
import android.util.Base64;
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

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * 文件与素材工具（全部走 SAF，不申请 MANAGE_EXTERNAL_STORAGE）
 *
 * 目录：pickFolder / listDir / createFolder
 * 文件：pickFile / readFile / writeFile / createDoc / renameDoc / deleteDoc
 *       copyDoc（字节级复制）/ moveDoc
 * 素材：saveImage / pickImage → 存在同目录 assets/ 下，返回相对路径
 * 快照：snapshotSave / snapshotList / snapshotRead / snapshotDelete / snapshotClear
 * 兜底：backupStatus / backupRestore（每次写之前留一份上一版）
 * 输出：saveAs / printHtml / copyHtml / shareFile
 */
@CapacitorPlugin(name = "MdFiles")
public class MdFilesPlugin extends Plugin {

    private String pendingText = null;
    private String pendingImageTree = null;
    private String pendingImageDir = null;
    private static WebView printHolder = null;

    private static final long MAX_BACKUP = 3L * 1024 * 1024;
    private static final int MAX_SNAPSHOTS = 20;
    private static final long MAX_SNAPSHOT_TOTAL = 2L * 1024 * 1024;

    /* ==================== 文件夹 ==================== */

    @PluginMethod
    public void pickFolder(PluginCall call) {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION
                | Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION
                | Intent.FLAG_GRANT_PREFIX_URI_PERMISSION);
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
        ret.put("name", displayName(uri, "文件夹"));
        ret.put("docId", safeTreeId(uri));
        call.resolve(ret);
    }

    private String safeTreeId(Uri tree) {
        try { return DocumentsContract.getTreeDocumentId(tree); } catch (Exception e) { return ""; }
    }

    /** 列一个目录：文件 + 子文件夹 */
    @PluginMethod
    public void listDir(PluginCall call) {
        String uriStr = call.getString("treeUri");
        String dirId = call.getString("dirDocId");
        if (uriStr == null) { call.reject("缺少 treeUri"); return; }
        Uri tree = Uri.parse(uriStr);
        if (dirId == null || dirId.isEmpty()) dirId = safeTreeId(tree);
        JSArray arr = new JSArray();
        ContentResolver cr = getContext().getContentResolver();
        try {
            Uri children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, dirId);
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
                    boolean isDir = DocumentsContract.Document.MIME_TYPE_DIR.equals(mime);
                    String name = c.getString(1);
                    if (name == null || name.startsWith(".")) continue;
                    if (!isDir && !isTextName(name, mime)) continue;
                    JSObject o = new JSObject();
                    String id = c.getString(0);
                    o.put("docId", id);
                    o.put("name", name);
                    o.put("mime", mime == null ? "" : mime);
                    o.put("size", c.isNull(3) ? 0 : c.getLong(3));
                    o.put("mtime", c.isNull(4) ? 0 : c.getLong(4));
                    o.put("isDir", isDir);
                    o.put("uri", isDir ? "" : DocumentsContract.buildDocumentUriUsingTree(tree, id).toString());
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

    @PluginMethod
    public void createFolder(PluginCall call) {
        String treeStr = call.getString("treeUri");
        String parentId = call.getString("parentDocId");
        String name = call.getString("name", "新建文件夹");
        if (treeStr == null) { call.reject("需要先授权文件夹"); return; }
        Uri tree = Uri.parse(treeStr);
        if (parentId == null || parentId.isEmpty()) parentId = safeTreeId(tree);
        try {
            Uri parent = DocumentsContract.buildDocumentUriUsingTree(tree, parentId);
            String finalName = uniqueName(tree, parentId, name, true);
            Uri created = DocumentsContract.createDocument(getContext().getContentResolver(),
                    parent, DocumentsContract.Document.MIME_TYPE_DIR, finalName);
            if (created == null) throw new Exception("系统不允许在这里建文件夹");
            JSObject ret = new JSObject();
            ret.put("docId", DocumentsContract.getDocumentId(created));
            ret.put("name", finalName);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("新建文件夹失败：" + e.getMessage());
        }
    }

    private boolean isTextName(String name, String mime) {
        if (name == null) return false;
        String n = name.toLowerCase(Locale.ROOT);
        if (n.endsWith(".md") || n.endsWith(".markdown") || n.endsWith(".mdown")
                || n.endsWith(".txt") || n.endsWith(".text") || n.endsWith(".srt")) return true;
        return "text/markdown".equals(mime) || "text/x-markdown".equals(mime);
    }

    /* ==================== 单个文件 ==================== */

    @PluginMethod
    public void pickFile(PluginCall call) {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("*/*");
        i.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"text/markdown", "text/x-markdown", "text/plain",
                "application/x-subrip", "text/srt"});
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
        ret.put("name", displayName(uri, "未命名.md"));
        call.resolve(ret);
    }

    @PluginMethod
    public void nameOf(PluginCall call) {
        String uriStr = call.getString("uri");
        JSObject ret = new JSObject();
        ret.put("name", uriStr == null ? "" : displayName(Uri.parse(uriStr), "未命名.md"));
        call.resolve(ret);
    }

    private String displayName(Uri uri, String fallback) {
        String name = null;
        try (Cursor c = getContext().getContentResolver()
                .query(uri, new String[]{DocumentsContract.Document.COLUMN_DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst()) name = c.getString(0);
        } catch (Exception ignored) { }
        if (name != null && !name.isEmpty()) return name;
        String p = uri.getLastPathSegment();
        if (p == null) return fallback;
        int s = p.lastIndexOf('/');
        return s >= 0 ? p.substring(s + 1) : p;
    }

    /** 单个文件的当前状态，用来判断有没有被别的 App 改过 */
    @PluginMethod
    public void statDoc(PluginCall call) {
        String uriStr = call.getString("uri");
        if (uriStr == null) { call.reject("缺少 uri"); return; }
        Uri uri = Uri.parse(uriStr);
        JSObject ret = new JSObject();
        try (Cursor c = getContext().getContentResolver().query(uri, new String[]{
                DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                DocumentsContract.Document.COLUMN_SIZE,
                DocumentsContract.Document.COLUMN_LAST_MODIFIED
        }, null, null, null)) {
            if (c != null && c.moveToFirst()) {
                ret.put("name", c.isNull(0) ? "" : c.getString(0));
                ret.put("size", c.isNull(1) ? 0 : c.getLong(1));
                ret.put("mtime", c.isNull(2) ? 0 : c.getLong(2));
            }
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("读不到文件状态：" + e.getMessage());
        }
    }

    @PluginMethod
    public void readFile(PluginCall call) {
        String uriStr = call.getString("uri");
        if (uriStr == null) { call.reject("缺少 uri"); return; }
        try {
            byte[] bytes = readBytes(Uri.parse(uriStr), 0);
            if (bytes == null) throw new Exception("文件不存在或没有权限");
            String[] dec = decodeText(bytes);
            JSObject ret = new JSObject();
            ret.put("text", dec[0]);
            // 记住原编码，保存时按原样写回：字幕文件经常是 GBK 或带 BOM 的 UTF-8
            ret.put("encoding", dec[1]);
            ret.put("name", displayName(Uri.parse(uriStr), "未命名.md"));
            ret.put("size", bytes.length);
            // 顺便把 mtime 带回去，省一次查询
            try (Cursor c = getContext().getContentResolver().query(Uri.parse(uriStr),
                    new String[]{DocumentsContract.Document.COLUMN_LAST_MODIFIED}, null, null, null)) {
                if (c != null && c.moveToFirst()) ret.put("mtime", c.isNull(0) ? 0 : c.getLong(0));
            } catch (Exception ignored) { }
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("打开失败：" + e.getMessage());
        }
    }

    @PluginMethod
    public void writeFile(PluginCall call) {
        String uriStr = call.getString("uri");
        String text = call.getString("text", "");
        String encoding = call.getString("encoding", "UTF-8");
        if (uriStr == null) { call.reject("缺少 uri"); return; }
        Uri uri = Uri.parse(uriStr);
        try {
            // 先留一份上一版，写坏了还能捞回来
            backupBefore(uri, text);
            write(uri, text, encoding);
            JSObject ret = new JSObject();
            ret.put("ok", true);
            ret.put("size", text == null ? 0 : text.getBytes(StandardCharsets.UTF_8).length);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("保存失败：" + e.getMessage());
        }
    }

    private void write(Uri uri, String text) throws Exception {
        write(uri, text, "UTF-8");
    }

    /** encoding: UTF-8 / UTF-8-BOM / GBK；认不出来的一律按 UTF-8 写 */
    private void write(Uri uri, String text, String encoding) throws Exception {
        String body = text == null ? "" : text;
        byte[] data;
        try {
            boolean bom = "UTF-8-BOM".equalsIgnoreCase(encoding);
            java.nio.charset.Charset cs = "GBK".equalsIgnoreCase(encoding)
                    ? java.nio.charset.Charset.forName("GBK") : StandardCharsets.UTF_8;
            byte[] b = body.getBytes(cs);
            if (bom) {
                data = new byte[b.length + 3];
                data[0] = (byte) 0xEF;
                data[1] = (byte) 0xBB;
                data[2] = (byte) 0xBF;
                System.arraycopy(b, 0, data, 3, b.length);
            } else {
                data = b;
            }
        } catch (Exception e) {
            data = body.getBytes(StandardCharsets.UTF_8);
        }
        ContentResolver cr = getContext().getContentResolver();
        OutputStream os;
        try {
            os = cr.openOutputStream(uri, "wt");
        } catch (Exception e) {
            os = cr.openOutputStream(uri, "w");
        }
        if (os == null) throw new Exception("无法写入");
        os.write(data);
        os.flush();
        os.close();
    }

    /** 严格按 UTF-8 解，失败再回退 GBK（老字幕文件常见）；返回 [文本, 编码] */
    private String[] decodeText(byte[] bytes) {
        if (bytes == null || bytes.length == 0) return new String[]{"", "UTF-8"};
        boolean bom = bytes.length >= 3 && (bytes[0] & 0xFF) == 0xEF
                && (bytes[1] & 0xFF) == 0xBB && (bytes[2] & 0xFF) == 0xBF;
        int off = bom ? 3 : 0;
        String utf = strictDecode(bytes, off, bytes.length - off, StandardCharsets.UTF_8);
        if (utf != null) return new String[]{utf, bom ? "UTF-8-BOM" : "UTF-8"};
        try {
            String gbk = strictDecode(bytes, 0, bytes.length, java.nio.charset.Charset.forName("GBK"));
            if (gbk != null) return new String[]{gbk, "GBK"};
        } catch (Exception ignored) {
        }
        return new String[]{new String(bytes, off, bytes.length - off, StandardCharsets.UTF_8),
                bom ? "UTF-8-BOM" : "UTF-8"};
    }

    private String strictDecode(byte[] bytes, int off, int len, java.nio.charset.Charset cs) {
        try {
            java.nio.charset.CharsetDecoder d = cs.newDecoder()
                    .onMalformedInput(java.nio.charset.CodingErrorAction.REPORT)
                    .onUnmappableCharacter(java.nio.charset.CodingErrorAction.REPORT);
            return d.decode(java.nio.ByteBuffer.wrap(bytes, off, len)).toString();
        } catch (Exception e) {
            return null;
        }
    }

    private byte[] readBytes(Uri uri, long limit) throws Exception {
        InputStream in = getContext().getContentResolver().openInputStream(uri);
        if (in == null) return null;
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        byte[] buf = new byte[16384];
        int n;
        long total = 0;
        while ((n = in.read(buf)) > 0) {
            bo.write(buf, 0, n);
            total += n;
            if (limit > 0 && total > limit) break;
        }
        in.close();
        return bo.toByteArray();
    }

    /* ==================== 新建 / 改名 / 删除 ==================== */

    @PluginMethod
    public void createDoc(PluginCall call) {
        String treeStr = call.getString("treeUri");
        String parentId = call.getString("parentDocId");
        String name = call.getString("name", "未命名.md");
        if (treeStr == null) { call.reject("需要先授权文件夹"); return; }
        Uri tree = Uri.parse(treeStr);
        if (parentId == null || parentId.isEmpty()) parentId = safeTreeId(tree);
        try {
            String finalName = uniqueName(tree, parentId, name, false);
            Uri parent = DocumentsContract.buildDocumentUriUsingTree(tree, parentId);
            Uri created = DocumentsContract.createDocument(getContext().getContentResolver(),
                    parent, mimeOfName(finalName), finalName);
            if (created == null) throw new Exception("系统不允许在这里新建文件");
            JSObject ret = new JSObject();
            ret.put("uri", created.toString());
            ret.put("name", displayName(created, finalName));
            ret.put("docId", DocumentsContract.getDocumentId(created));
            ret.put("renamed", !finalName.equals(name));
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("新建失败：" + e.getMessage());
        }
    }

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
            if (renamed != null) {
                ret.put("uri", renamed.toString());
                ret.put("name", displayName(renamed, newName));
            }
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

    /* ==================== 复制 / 移动 ==================== */

    /**
     * 字节级复制：BOM、CRLF、front matter、表格对齐、空行全部原样保留。
     * 名字冲突时自动加 (2)(3)，绝不覆盖。
     */
    @PluginMethod
    public void copyDoc(PluginCall call) {
        String treeStr = call.getString("treeUri");
        String srcId = call.getString("srcDocId");
        String targetId = call.getString("targetDocId");
        String desired = call.getString("name", "副本.md");
        if (treeStr == null || srcId == null) { call.reject("参数不全"); return; }
        Uri tree = Uri.parse(treeStr);
        ContentResolver cr = getContext().getContentResolver();
        if (targetId == null || targetId.isEmpty()) targetId = safeTreeId(tree);
        Uri created = null;
        try {
            Uri targetDir = DocumentsContract.buildDocumentUriUsingTree(tree, targetId);
            Uri src = DocumentsContract.buildDocumentUriUsingTree(tree, srcId);
            String name = uniqueName(tree, targetId, desired, false);

            byte[] data = readBytes(src, 0);
            if (data == null) throw new Exception("读不到原文件");

            created = DocumentsContract.createDocument(cr, targetDir, mimeOfName(name), name);
            if (created == null) throw new Exception("目标文件夹不允许写入");

            OutputStream os = cr.openOutputStream(created, "wt");
            if (os == null) throw new Exception("写不进目标文件");
            os.write(data);
            os.flush();
            os.close();

            // 校验字节数，防止半截文件
            byte[] check = readBytes(created, 0);
            if (check == null || check.length != data.length) {
                throw new Exception("写入不完整");
            }

            JSObject ret = new JSObject();
            ret.put("ok", true);
            ret.put("uri", created.toString());
            ret.put("docId", DocumentsContract.getDocumentId(created));
            ret.put("name", displayName(created, name));
            ret.put("size", data.length);
            call.resolve(ret);
        } catch (Exception e) {
            if (created != null) {
                try { DocumentsContract.deleteDocument(cr, created); } catch (Exception ignored) { }
            }
            String msg = String.valueOf(e.getMessage());
            if (msg.contains("ENOSPC") || msg.toLowerCase(Locale.ROOT).contains("space")) {
                msg = "存储空间不够了";
            }
            call.reject("创建副本失败：" + msg);
        }
    }

    @PluginMethod
    public void exitApp(PluginCall call) {
        call.resolve();
        getActivity().runOnUiThread(() -> getActivity().finish());
    }

    @PluginMethod
    public void moveDoc(PluginCall call) {
        String treeStr = call.getString("treeUri");
        String docId = call.getString("docId");
        String fromId = call.getString("fromDirDocId");
        String toId = call.getString("toDirDocId");
        if (treeStr == null || docId == null || toId == null) { call.reject("参数不全"); return; }
        Uri tree = Uri.parse(treeStr);
        ContentResolver cr = getContext().getContentResolver();
        if (fromId == null || fromId.isEmpty()) fromId = safeTreeId(tree);
        try {
            Uri src = DocumentsContract.buildDocumentUriUsingTree(tree, docId);
            Uri from = DocumentsContract.buildDocumentUriUsingTree(tree, fromId);
            Uri to = DocumentsContract.buildDocumentUriUsingTree(tree, toId);

            if (fromId.equals(toId)) {
                JSObject ret = new JSObject();
                ret.put("ok", true);
                ret.put("same", true);
                call.resolve(ret);
                return;
            }

            Uri moved = null;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                try { moved = DocumentsContract.moveDocument(cr, src, from, to); } catch (Exception ignored) { }
            }
            if (moved == null) {
                // 老系统或不支持移动的 provider：复制一份再删原件
                byte[] data = readBytes(src, 0);
                if (data == null) throw new Exception("读不到原文件");
                String name = uniqueName(tree, toId, displayName(src, "文件.md"), false);
                Uri created = DocumentsContract.createDocument(cr, to, mimeOfName(name), name);
                if (created == null) throw new Exception("目标文件夹不允许写入");
                OutputStream os = cr.openOutputStream(created, "wt");
                if (os == null) throw new Exception("写不进目标文件");
                os.write(data);
                os.flush();
                os.close();
                boolean del = DocumentsContract.deleteDocument(cr, src);
                if (!del) throw new Exception("复制成功但删不掉原文件，请手动删");
                moved = created;
            }
            JSObject ret = new JSObject();
            ret.put("ok", true);
            ret.put("uri", moved.toString());
            ret.put("name", displayName(moved, "文件.md"));
            ret.put("docId", DocumentsContract.getDocumentId(moved));
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("移动失败：" + e.getMessage());
        }
    }

    /* ==================== 图片素材 ==================== */

    /** 把 base64 图片写进 同目录/assets/，返回相对路径 */
    @PluginMethod
    public void saveImage(PluginCall call) {
        String treeStr = call.getString("treeUri");
        String parentId = call.getString("parentDocId");
        String b64 = call.getString("base64");
        String mime = call.getString("mime", "image/png");
        String base = call.getString("name", "");
        if (treeStr == null || b64 == null) { call.reject("参数不全"); return; }
        Uri tree = Uri.parse(treeStr);
        try {
            String ext = extOfMime(mime);
            byte[] data = Base64.decode(b64, Base64.DEFAULT);
            if (data.length == 0) throw new Exception("图片是空的");
            if (data.length > 12 * 1024 * 1024) throw new Exception("图片超过 12MB");

            String dirId = ensureAssetsDir(tree, parentId);
            String name = (base == null || base.isEmpty())
                    ? "img-" + new SimpleDateFormat("yyyyMMdd-HHmmss", Locale.ROOT).format(new Date()) + "." + ext
                    : base;
            name = uniqueName(tree, dirId, name, false);

            Uri dirUri = DocumentsContract.buildDocumentUriUsingTree(tree, dirId);
            Uri created = DocumentsContract.createDocument(getContext().getContentResolver(),
                    dirUri, mime, name);
            if (created == null) throw new Exception("建不了图片文件");
            OutputStream os = getContext().getContentResolver().openOutputStream(created, "wt");
            if (os == null) throw new Exception("写不进图片");
            os.write(data);
            os.flush();
            os.close();

            JSObject ret = new JSObject();
            ret.put("ok", true);
            ret.put("rel", "assets/" + name);
            ret.put("name", name);
            ret.put("uri", created.toString());
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("存图片失败：" + e.getMessage());
        }
    }

    /** 从相册选一张图，复制进 同目录/assets/ */
    @PluginMethod
    public void pickImage(PluginCall call) {
        String treeStr = call.getString("treeUri");
        String parentId = call.getString("parentDocId");
        if (treeStr == null) { call.reject("这个文件不在文件夹里，存不了配图"); return; }
        pendingImageTree = treeStr;
        pendingImageDir = parentId;
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("image/*");
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        startActivityForResult(call, i, "imagePicked");
    }

    @ActivityCallback
    private void imagePicked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        String treeStr = pendingImageTree;
        String parentId = pendingImageDir;
        pendingImageTree = null;
        pendingImageDir = null;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null
                || result.getData().getData() == null) {
            call.reject("cancel");
            return;
        }
        try {
            Uri picked = result.getData().getData();
            byte[] data = readBytes(picked, 12L * 1024 * 1024);
            if (data == null || data.length == 0) throw new Exception("这张图读不出来");
            String mime = getContext().getContentResolver().getType(picked);
            if (mime == null || !mime.startsWith("image/")) mime = "image/png";
            String ext = extOfMime(mime);

            Uri tree = Uri.parse(treeStr);
            String dirId = ensureAssetsDir(tree, parentId);
            String name = "img-" + new SimpleDateFormat("yyyyMMdd-HHmmss", Locale.ROOT).format(new Date()) + "." + ext;
            name = uniqueName(tree, dirId, name, false);

            Uri dirUri = DocumentsContract.buildDocumentUriUsingTree(tree, dirId);
            Uri created = DocumentsContract.createDocument(getContext().getContentResolver(),
                    dirUri, mime, name);
            if (created == null) throw new Exception("建不了图片文件");
            OutputStream os = getContext().getContentResolver().openOutputStream(created, "wt");
            if (os == null) throw new Exception("写不进图片");
            os.write(data);
            os.flush();
            os.close();

            JSObject ret = new JSObject();
            ret.put("ok", true);
            ret.put("rel", "assets/" + name);
            ret.put("name", name);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("存图片失败：" + e.getMessage());
        }
    }

    private String ensureAssetsDir(Uri tree, String parentId) throws Exception {
        String pid = (parentId == null || parentId.isEmpty()) ? safeTreeId(tree) : parentId;
        String found = findChildDir(tree, pid, "assets");
        if (found != null) return found;
        Uri parent = DocumentsContract.buildDocumentUriUsingTree(tree, pid);
        Uri created = DocumentsContract.createDocument(getContext().getContentResolver(),
                parent, DocumentsContract.Document.MIME_TYPE_DIR, "assets");
        if (created == null) throw new Exception("建不了 assets 文件夹");
        return DocumentsContract.getDocumentId(created);
    }

    private String findChildDir(Uri tree, String parentId, String name) {
        try {
            Uri children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, parentId);
            try (Cursor c = getContext().getContentResolver().query(children, new String[]{
                    DocumentsContract.Document.COLUMN_DOCUMENT_ID,
                    DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                    DocumentsContract.Document.COLUMN_MIME_TYPE
            }, null, null, null)) {
                if (c != null) {
                    while (c.moveToNext()) {
                        if (DocumentsContract.Document.MIME_TYPE_DIR.equals(c.getString(2))
                                && name.equals(c.getString(1))) return c.getString(0);
                    }
                }
            }
        } catch (Exception ignored) { }
        return null;
    }

    private String extOfMime(String mime) {
        String m = mime == null ? "" : mime.toLowerCase(Locale.ROOT);
        if (m.contains("jpeg") || m.contains("jpg")) return "jpg";
        if (m.contains("webp")) return "webp";
        if (m.contains("gif")) return "gif";
        if (m.contains("bmp")) return "bmp";
        return "png";
    }

    private String mimeOfName(String name) {
        String n = name == null ? "" : name.toLowerCase(Locale.ROOT);
        if (n.endsWith(".md") || n.endsWith(".markdown") || n.endsWith(".mdown")) return "text/markdown";
        if (n.endsWith(".txt") || n.endsWith(".text")) return "text/plain";
        if (n.endsWith(".srt")) return "text/plain";
        if (n.endsWith(".html") || n.endsWith(".htm")) return "text/html";
        if (n.endsWith(".png")) return "image/png";
        if (n.endsWith(".jpg") || n.endsWith(".jpeg")) return "image/jpeg";
        return "application/octet-stream";
    }

    /* ==================== 名字去重 ==================== */

    private Set<String> namesIn(Uri tree, String dirId) {
        Set<String> set = new HashSet<>();
        try {
            Uri children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, dirId);
            try (Cursor c = getContext().getContentResolver().query(children,
                    new String[]{DocumentsContract.Document.COLUMN_DISPLAY_NAME}, null, null, null)) {
                if (c != null) {
                    while (c.moveToNext()) {
                        String n = c.getString(0);
                        if (n != null) set.add(n.toLowerCase(Locale.ROOT));
                    }
                }
            }
        } catch (Exception ignored) { }
        return set;
    }

    private String uniqueName(Uri tree, String dirId, String desired, boolean isDir) {
        String want = (desired == null || desired.trim().isEmpty()) ? (isDir ? "新建文件夹" : "未命名.md") : desired.trim();
        Set<String> names = namesIn(tree, dirId);
        if (!names.contains(want.toLowerCase(Locale.ROOT))) return want;

        String base = want, ext = "";
        int dot = want.lastIndexOf('.');
        if (!isDir && dot > 0) { base = want.substring(0, dot); ext = want.substring(dot); }
        for (int i = 2; i < 999; i++) {
            String cand = base + "(" + i + ")" + ext;
            if (!names.contains(cand.toLowerCase(Locale.ROOT))) return cand;
        }
        return base + "-" + System.currentTimeMillis() + ext;
    }

    /* ==================== 快照（应用私有目录） ==================== */

    private File keyDir(String key) {
        File root = new File(getContext().getFilesDir(), "versions");
        File d = new File(root, hash(key));
        if (!d.exists()) d.mkdirs();
        return d;
    }

    private String hash(String s) {
        try {
            MessageDigest md = MessageDigest.getInstance("MD5");
            byte[] b = md.digest((s == null ? "" : s).getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte x : b) sb.append(String.format(Locale.ROOT, "%02x", x));
            return sb.toString();
        } catch (Exception e) {
            return "k" + Math.abs((s == null ? "" : s).hashCode());
        }
    }

    @PluginMethod
    public void snapshotSave(PluginCall call) {
        String key = call.getString("key");
        String text = call.getString("text", "");
        if (key == null) { call.reject("缺少 key"); return; }
        try {
            File d = keyDir(key);
            long now = System.currentTimeMillis();
            File f = new File(d, now + ".md");
            FileOutputStream fo = new FileOutputStream(f);
            fo.write(text.getBytes(StandardCharsets.UTF_8));
            fo.flush();
            fo.close();
            prune(d);

            JSObject ret = new JSObject();
            ret.put("id", String.valueOf(now));
            ret.put("at", now);
            ret.put("size", f.length());
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("存快照失败：" + e.getMessage());
        }
    }

    private void prune(File d) {
        File[] fs = d.listFiles();
        if (fs == null) return;
        List<File> list = new ArrayList<>();
        for (File f : fs) if (f.isFile() && f.getName().endsWith(".md")) list.add(f);
        list.sort((a, b) -> Long.compare(b.lastModified(), a.lastModified()));
        long total = 0;
        for (int i = 0; i < list.size(); i++) {
            File f = list.get(i);
            total += f.length();
            if (i >= MAX_SNAPSHOTS || total > MAX_SNAPSHOT_TOTAL) f.delete();
        }
    }

    @PluginMethod
    public void snapshotList(PluginCall call) {
        String key = call.getString("key");
        if (key == null) { call.reject("缺少 key"); return; }
        JSArray arr = new JSArray();
        File[] fs = keyDir(key).listFiles();
        if (fs != null) {
            List<File> list = new ArrayList<>();
            for (File f : fs) if (f.isFile() && f.getName().endsWith(".md")) list.add(f);
            list.sort((a, b) -> Long.compare(b.lastModified(), a.lastModified()));
            for (File f : list) {
                JSObject o = new JSObject();
                o.put("id", f.getName().replace(".md", ""));
                o.put("at", f.lastModified());
                o.put("size", f.length());
                arr.put(o);
            }
        }
        JSObject ret = new JSObject();
        ret.put("items", arr);
        call.resolve(ret);
    }

    @PluginMethod
    public void snapshotRead(PluginCall call) {
        String key = call.getString("key");
        String id = call.getString("id");
        if (key == null || id == null) { call.reject("参数不全"); return; }
        try {
            File f = new File(keyDir(key), id.replaceAll("[^0-9]", "") + ".md");
            if (!f.exists()) throw new Exception("这个快照已经被清掉了");
            byte[] b = new byte[(int) f.length()];
            FileInputStream fi = new FileInputStream(f);
            int off = 0;
            while (off < b.length) {
                int n = fi.read(b, off, b.length - off);
                if (n <= 0) break;
                off += n;
            }
            fi.close();
            JSObject ret = new JSObject();
            ret.put("text", new String(b, StandardCharsets.UTF_8));
            ret.put("at", f.lastModified());
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("读快照失败：" + e.getMessage());
        }
    }

    @PluginMethod
    public void snapshotDelete(PluginCall call) {
        String key = call.getString("key");
        String id = call.getString("id");
        if (key == null || id == null) { call.reject("参数不全"); return; }
        File f = new File(keyDir(key), id.replaceAll("[^0-9]", "") + ".md");
        JSObject ret = new JSObject();
        ret.put("ok", f.exists() && f.delete());
        call.resolve(ret);
    }

    @PluginMethod
    public void snapshotClear(PluginCall call) {
        String key = call.getString("key");
        if (key == null) { call.reject("缺少 key"); return; }
        File[] fs = keyDir(key).listFiles();
        if (fs != null) for (File f : fs) f.delete();
        call.resolve(new JSObject());
    }

    /* ==================== 保存前备份 ==================== */

    private void backupBefore(Uri uri, String newText) {
        try {
            File dir = new File(getContext().getFilesDir(), "backup");
            if (!dir.exists()) dir.mkdirs();
            long size = 0;
            try (Cursor c = getContext().getContentResolver().query(uri,
                    new String[]{DocumentsContract.Document.COLUMN_SIZE}, null, null, null)) {
                if (c != null && c.moveToFirst()) size = c.isNull(0) ? 0 : c.getLong(0);
            }
            if (size <= 0 || size > MAX_BACKUP) return;

            byte[] old = readBytes(uri, MAX_BACKUP);
            if (old == null || old.length == 0) return;
            // 内容一样就不用备份
            if (newText != null && decodeText(old)[0].equals(newText)) return;

            File bin = new File(dir, "last.md");
            FileOutputStream fo = new FileOutputStream(bin);
            fo.write(old);
            fo.flush();
            fo.close();

            JSONObject meta = new JSONObject();
            meta.put("uri", uri.toString());
            meta.put("name", displayName(uri, ""));
            meta.put("at", System.currentTimeMillis());
            FileOutputStream mf = new FileOutputStream(new File(dir, "last.json"));
            mf.write(meta.toString().getBytes(StandardCharsets.UTF_8));
            mf.flush();
            mf.close();
        } catch (Exception ignored) { }
    }

    @PluginMethod
    public void backupStatus(PluginCall call) {
        JSObject ret = new JSObject();
        try {
            File dir = new File(getContext().getFilesDir(), "backup");
            File bin = new File(dir, "last.md");
            File meta = new File(dir, "last.json");
            if (bin.exists() && meta.exists()) {
                byte[] b = new byte[(int) meta.length()];
                FileInputStream fi = new FileInputStream(meta);
                int off = 0;
                while (off < b.length) { int n = fi.read(b, off, b.length - off); if (n <= 0) break; off += n; }
                fi.close();
                JSONObject o = new JSONObject(new String(b, StandardCharsets.UTF_8));
                ret.put("ok", true);
                ret.put("uri", o.optString("uri", ""));
                ret.put("name", o.optString("name", ""));
                ret.put("at", o.optLong("at", 0));
                ret.put("size", bin.length());
            } else {
                ret.put("ok", false);
            }
        } catch (Exception e) {
            ret.put("ok", false);
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void backupRestore(PluginCall call) {
        try {
            File dir = new File(getContext().getFilesDir(), "backup");
            File bin = new File(dir, "last.md");
            if (!bin.exists()) throw new Exception("没有备份");
            byte[] b = new byte[(int) bin.length()];
            FileInputStream fi = new FileInputStream(bin);
            int off = 0;
            while (off < b.length) { int n = fi.read(b, off, b.length - off); if (n <= 0) break; off += n; }
            fi.close();
            JSObject ret = new JSObject();
            ret.put("text", decodeText(b)[0]);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("恢复失败：" + e.getMessage());
        }
    }

    /* ==================== 另存为 / 打印 / 复制 / 分享 ==================== */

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
            ret.put("name", displayName(uri, "文件"));
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("写不进去：" + e.getMessage());
        }
    }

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
                        v.postDelayed(go, 350);
                    }
                });
                wv.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
                new Handler(Looper.getMainLooper()).postDelayed(go, 3000);
            } catch (Exception e) {
                call.reject("打印失败：" + e.getMessage());
            }
        });
    }

    /** 复制为富文本（粘到微信/邮件里保留格式） */
    @PluginMethod
    public void copyHtml(PluginCall call) {
        final String html = call.getString("html", "");
        final String text = call.getString("text", "");
        getActivity().runOnUiThread(() -> {
            try {
                ClipboardManager cm = (ClipboardManager) getActivity()
                        .getSystemService(Context.CLIPBOARD_SERVICE);
                ClipData clip = ClipData.newHtmlText("markdown", text, html);
                cm.setPrimaryClip(clip);
                call.resolve(new JSObject());
            } catch (Exception e) {
                call.reject("复制失败：" + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void shareFile(PluginCall call) {
        final String uriStr = call.getString("uri", "");
        final String mime = call.getString("mime", "text/markdown");
        final String title = call.getString("title", "分享");
        final String text = call.getString("text", "");
        getActivity().runOnUiThread(() -> {
            try {
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType(mime);
                if (uriStr != null && !uriStr.isEmpty()) {
                    i.putExtra(Intent.EXTRA_STREAM, Uri.parse(uriStr));
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                }
                if (text != null && !text.isEmpty()) i.putExtra(Intent.EXTRA_TEXT, text);
                i.putExtra(Intent.EXTRA_SUBJECT, title);
                getActivity().startActivity(Intent.createChooser(i, title));
                call.resolve(new JSObject());
            } catch (Exception e) {
                call.reject("分享失败：" + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void shareText(PluginCall call) {
        final String text = call.getString("text", "");
        final String title = call.getString("title", "分享");
        getActivity().runOnUiThread(() -> {
            try {
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("text/plain");
                i.putExtra(Intent.EXTRA_TEXT, text);
                getActivity().startActivity(Intent.createChooser(i, title));
                call.resolve(new JSObject());
            } catch (Exception e) {
                call.reject("分享失败：" + e.getMessage());
            }
        });
    }
}
