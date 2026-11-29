package it.amico.namoid

import android.annotation.SuppressLint
import android.app.Activity
import android.app.Dialog
import android.content.Context
import android.graphics.Color
import android.net.Uri
import android.util.Base64
import android.util.TypedValue
import android.view.Gravity
import android.view.ViewGroup
import android.view.Window
import android.view.WindowManager
import android.webkit.CookieManager
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.security.MessageDigest
import java.security.SecureRandom
import java.util.concurrent.Executors

/**
 * TONE3000 tutto dentro l'app (API v1, OAuth 2.0 con PKCE).
 *
 *  - Accesso e catalogo completo (flusso "Select") si aprono in una finestra interna (WebView a tutto schermo):
 *    il ritorno namoid://t3k lo intercetta la finestra stessa, senza passare dal browser.
 *  - Ricerca, tendenze, preferiti e cronologia: chiamate all'API dalla pagina dell'app (api()), con il token salvato.
 *  - Download del modello scelto (model_url con il token), poi la pagina lo manda al pedale.
 *
 * Serve la chiave pubblica (client_id) dell'utente, con namoid://t3k tra gli indirizzi di ritorno. Nessuna chiave
 * segreta nell'app. Le risposte tornano alla pagina come window.t3k(evento, json).
 */
class T3k(private val act: Activity, private val js: (String) -> Unit) {
    companion object {
        const val BASE = "https://www.tone3000.com/api/v1"
        const val REDIRECT = "namoid://t3k"
        /* percorsi dell'API che la pagina puo' chiamare (solo lettura, piu' i preferiti) */
        private val ALLOWED = Regex("^/(user|tones/(search|trending|latest|favorited|downloaded|created)|tones/[0-9]+|tones/[0-9]+/favorite|models|models/[0-9]+|makes|tags)(\\?.*)?$")
    }
    private val io = Executors.newFixedThreadPool(2)
    private val prefs = act.getSharedPreferences("t3k", Context.MODE_PRIVATE)
    private var dlg: Dialog? = null

    private fun emit(ev: String, o: JSONObject) = js("window.t3k && window.t3k(${JSONObject.quote(ev)}, ${o})")
    private fun err(msg: String, id: Int = -1) = emit("error", JSONObject().put("msg", msg).put("id", id))
    private fun b64url(b: ByteArray) = Base64.encodeToString(b, Base64.URL_SAFE or Base64.NO_PADDING or Base64.NO_WRAP)
    private fun enc(s: String) = URLEncoder.encode(s, "UTF-8")

    /* ---------------- accesso e scelta (finestra interna) ---------------- */
    /** mode: "login" (solo accesso) o "select" (catalogo completo); format: "nam" o "ir" */
    fun open(clientId: String, mode: String, format: String) {
        if (clientId.isBlank()) { err("Add your TONE3000 key first"); return }
        val rnd = SecureRandom()
        val verifier = b64url(ByteArray(48).also { rnd.nextBytes(it) })
        val challenge = b64url(MessageDigest.getInstance("SHA-256").digest(verifier.toByteArray(Charsets.US_ASCII)))
        val state = b64url(ByteArray(16).also { rnd.nextBytes(it) })
        prefs.edit().putString("cid", clientId.trim()).putString("ver", verifier).putString("state", state).putString("fmt", format).apply()
        val u = StringBuilder("$BASE/oauth/authorize?response_type=code")
            .append("&client_id=").append(enc(clientId.trim()))
            .append("&redirect_uri=").append(enc(REDIRECT))
            .append("&code_challenge=").append(challenge)
            .append("&code_challenge_method=S256")
            .append("&state=").append(state)
        if (mode == "select") {
            u.append("&prompt=select_tone&preview=true&format=").append(if (format == "ir") "ir" else "nam")
            if (format != "ir") u.append("&architecture=2")
        }
        showWeb(u.toString(), if (mode == "select") "TONE3000 catalog" else "Sign in to TONE3000")
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun showWeb(url: String, title: String) {
        dlg?.dismiss()
        val d = Dialog(act, android.R.style.Theme_DeviceDefault_NoActionBar)
        d.requestWindowFeature(Window.FEATURE_NO_TITLE)
        val dp = { v: Int -> TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v.toFloat(), act.resources.displayMetrics).toInt() }
        val root = LinearLayout(act).apply { orientation = LinearLayout.VERTICAL; setBackgroundColor(Color.rgb(9, 10, 14)) }
        val bar = LinearLayout(act).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(16), dp(10), dp(8), dp(10)); setBackgroundColor(Color.rgb(18, 21, 27))
        }
        val tv = TextView(act).apply { text = title; setTextColor(Color.rgb(238, 241, 246)); textSize = 16f }
        val close = TextView(act).apply {
            text = "Close"; setTextColor(Color.rgb(152, 161, 176)); textSize = 15f
            setPadding(dp(14), dp(8), dp(14), dp(8))
        }
        bar.addView(tv, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        bar.addView(close)
        val frame = FrameLayout(act)
        val web = WebView(act)
        val spin = ProgressBar(act)
        frame.addView(web, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        frame.addView(spin, FrameLayout.LayoutParams(dp(40), dp(40), Gravity.CENTER))
        root.addView(bar, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
        root.addView(frame, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
        CookieManager.getInstance().setAcceptCookie(true)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.mediaPlaybackRequiresUserGesture = false        /* anteprime audio del catalogo */
        web.setBackgroundColor(Color.rgb(9, 10, 14))
        var done = false
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, req: WebResourceRequest): Boolean = intercept(req.url)
            @Deprecated("API vecchie")
            override fun shouldOverrideUrlLoading(view: WebView, url: String): Boolean = intercept(Uri.parse(url))
            private fun intercept(u: Uri): Boolean {
                if (u.scheme == "namoid") { done = true; d.dismiss(); handle(u); return true }
                if (u.scheme != "https" && u.scheme != "http") return true                 /* altri schemi: ignorati */
                return false
            }
            override fun onPageFinished(view: WebView, url: String?) { spin.visibility = android.view.View.GONE }
        }
        close.setOnClickListener { d.dismiss() }
        d.setOnKeyListener { _, code, ev ->
            if (code == android.view.KeyEvent.KEYCODE_BACK && ev.action == android.view.KeyEvent.ACTION_UP) {
                if (web.canGoBack()) web.goBack() else d.dismiss(); true
            } else false
        }
        d.setOnDismissListener {
            CookieManager.getInstance().flush()
            web.stopLoading(); web.destroy()
            if (!done) emit("canceled", JSONObject())
            if (dlg === d) dlg = null
        }
        d.setContentView(root)
        d.window?.setLayout(WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.MATCH_PARENT)
        @Suppress("DEPRECATION")
        d.window?.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE)
        dlg = d
        d.show()
        web.loadUrl(url)
    }

    /** ritorno da TONE3000 (dalla finestra interna o, per sicurezza, da un deep link). true se era per noi */
    fun handle(uri: Uri?): Boolean {
        if (uri == null || uri.scheme != "namoid" || uri.host != "t3k") return false
        val error = uri.getQueryParameter("error")
        val code = uri.getQueryParameter("code")
        val tone = uri.getQueryParameter("tone_id")
        if (uri.getQueryParameter("canceled") == "true") { emit("canceled", JSONObject()); return true }
        if (error != null) { err("TONE3000: " + (uri.getQueryParameter("error_description") ?: error)); return true }
        if (uri.getQueryParameter("state") != prefs.getString("state", null)) { err("TONE3000: the answer does not match the request, try again"); return true }
        io.execute {
            try {
                if (code != null) exchange(code)
                emit("login", JSONObject())
                if (tone != null) emit("tone", JSONObject().put("id", tone.toLongOrNull() ?: 0).put("fmt", prefs.getString("fmt", "nam")))
            } catch (e: Exception) { err("TONE3000: " + (e.message ?: "connection error")) }
        }
        return true
    }

    /* ---------------- API dalla pagina ---------------- */
    /** chiamata all'API (path relativo a /api/v1, es. "/tones/search?query=plexi"); risposta come evento "api" con lo stesso id */
    fun api(id: Int, method: String, path: String) {
        io.execute {
            try {
                if (!ALLOWED.matches(path)) throw Exception("not allowed")
                val m = method.uppercase()
                if (m != "GET" && !(path.matches(Regex("^/tones/[0-9]+/favorite$")) && (m == "PUT" || m == "DELETE"))) throw Exception("not allowed")
                val b = call(m, BASE + path)
                val txt = String(b, Charsets.UTF_8).trim()
                emit("api", JSONObject().put("id", id).put("data", if (txt.isEmpty()) JSONObject() else if (txt.startsWith("[")) org.json.JSONArray(txt) else JSONObject(txt)))
            } catch (e: HttpErr) {
                if (e.code == 401) logout()
                emit("api", JSONObject().put("id", id).put("err", e.message ?: "error").put("code", e.code))
            } catch (e: Exception) {
                emit("api", JSONObject().put("id", id).put("err", e.message ?: "connection error"))
            }
        }
    }

    /** scarica un modello (model_url) e lo passa alla pagina in base64 */
    fun download(url: String, name: String) {
        io.execute {
            try {
                if (!url.startsWith("https://")) throw Exception("bad download address")
                val b = call("GET", url)
                emit("file", JSONObject().put("name", name).put("b64", Base64.encodeToString(b, Base64.NO_WRAP)))
            } catch (e: Exception) { err("Download failed: " + (e.message ?: "connection error")) }
        }
    }

    fun logout() { prefs.edit().remove("at").remove("rt").remove("exp").apply() }
    fun loggedIn() = prefs.getString("rt", null) != null || prefs.getString("at", null) != null

    /* ---------------- HTTP ---------------- */
    private fun exchange(code: String) {
        val o = post("$BASE/oauth/token", "grant_type=authorization_code&code=${enc(code)}&code_verifier=${enc(prefs.getString("ver", "") ?: "")}" +
                "&redirect_uri=${enc(REDIRECT)}&client_id=${enc(prefs.getString("cid", "") ?: "")}")
        save(o)
    }
    @Synchronized private fun refresh(): Boolean {
        val rt = prefs.getString("rt", null) ?: return false
        return try {
            save(post("$BASE/oauth/token", "grant_type=refresh_token&refresh_token=${enc(rt)}&client_id=${enc(prefs.getString("cid", "") ?: "")}")); true
        } catch (e: HttpErr) { if (e.code in 400..401) logout(); false } catch (e: Exception) { false }
    }
    private fun save(o: JSONObject) {
        val at = o.optString("access_token")
        if (at.isEmpty()) throw Exception(o.optString("error_description", o.optString("error", "no token")))
        prefs.edit().putString("at", at).putString("rt", o.optString("refresh_token", prefs.getString("rt", "") ?: ""))
            .putLong("exp", System.currentTimeMillis() + 1000L * o.optLong("expires_in", 3600)).apply()
    }
    private fun token(): String {
        if (System.currentTimeMillis() > prefs.getLong("exp", 0) - 60000) refresh()
        return prefs.getString("at", null) ?: throw HttpErr(401, "Sign in to TONE3000")
    }
    private fun open(url: String, auth: Boolean): HttpURLConnection {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 15000; c.readTimeout = 60000
        c.setRequestProperty("Accept", "application/json")
        if (auth) c.setRequestProperty("Authorization", "Bearer " + token())
        return c
    }
    private fun read(c: HttpURLConnection): ByteArray {
        val code = c.responseCode
        val s = if (code in 200..299) (if (code == 204) null else c.inputStream) else (c.errorStream ?: throw HttpErr(code, "HTTP $code"))
        val out = ByteArrayOutputStream()
        s?.use { it.copyTo(out) }
        if (code !in 200..299) {
            val t = String(out.toByteArray(), Charsets.UTF_8)
            val m = try { JSONObject(t).let { it.optString("error_description", it.optString("message", it.optString("error", ""))) } } catch (e: Exception) { "" }
            throw HttpErr(code, when {
                code == 429 -> "TONE3000 is busy: too many requests, try again in a minute"
                m.isNotEmpty() -> m
                else -> "HTTP $code"
            })
        }
        return out.toByteArray()
    }
    class HttpErr(val code: Int, msg: String) : Exception(msg)
    private fun call(method: String, url: String): ByteArray {
        fun once(): ByteArray { val c = open(url, true); c.requestMethod = method; return read(c) }
        return try { once() } catch (e: HttpErr) { if (e.code == 401 && refresh()) once() else throw e }
    }
    private fun post(url: String, form: String): JSONObject {
        val c = open(url, false)
        c.requestMethod = "POST"; c.doOutput = true
        c.setRequestProperty("Content-Type", "application/x-www-form-urlencoded")
        c.outputStream.use { it.write(form.toByteArray(Charsets.UTF_8)) }
        return JSONObject(String(read(c), Charsets.UTF_8))
    }
}
