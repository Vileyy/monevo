package com.monevo.banknotification

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONObject

/**
 * Persists two things between service and app process:
 *
 * - the allowlist of banking app package names (owned by the JS layer, which
 *   derives it from `SUPPORTED_BANKS` so both sides stay in sync), and
 * - a bounded queue of raw notification payloads captured while the app was not
 *   running, drained on the next launch.
 */
object BankNotificationStore {
  private const val PREFS_NAME = "monevo_bank_notifications"
  private const val KEY_ALLOWLIST = "allowed_packages"
  private const val KEY_QUEUE = "pending_notifications"
  private const val MAX_QUEUE_SIZE = 25

  private fun prefs(context: Context): SharedPreferences =
    context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

  fun setAllowedPackages(context: Context, packages: List<String>) {
    val normalized =
      packages
        .map { it.trim().lowercase() }
        .filter { it.isNotEmpty() }
        .toSet()
    prefs(context).edit().putStringSet(KEY_ALLOWLIST, normalized).apply()
  }

  fun isPackageAllowed(context: Context, packageName: String): Boolean {
    val allowed = prefs(context).getStringSet(KEY_ALLOWLIST, emptySet()) ?: emptySet()
    return allowed.contains(packageName.lowercase())
  }

  /**
   * Appends a payload to the queue. Returns false when the same notification
   * (same system key + post time) is already queued, which happens when an app
   * updates a notification in place.
   */
  @Synchronized
  fun enqueue(context: Context, payload: Map<String, Any?>): Boolean {
    val queue = readQueue(context)
    val key = payload["key"]?.toString().orEmpty()
    val timestamp =
      (payload["timestamp"] as? Number)?.toLong() ?: System.currentTimeMillis()

    if (key.isNotEmpty()) {
      for (index in 0 until queue.length()) {
        val entry = queue.optJSONObject(index) ?: continue
        if (entry.optString("key") == key && entry.optLong("timestamp", 0L) == timestamp) {
          return false
        }
      }
    }

    val entry = JSONObject()
    entry.put("packageName", payload["packageName"]?.toString().orEmpty())
    entry.put("title", payload["title"]?.toString().orEmpty())
    entry.put("text", payload["text"]?.toString().orEmpty())
    entry.put("subText", payload["subText"]?.toString().orEmpty())
    entry.put("timestamp", timestamp)
    if (key.isNotEmpty()) {
      entry.put("key", key)
    }

    queue.put(entry)
    while (queue.length() > MAX_QUEUE_SIZE) {
      queue.remove(0)
    }
    prefs(context).edit().putString(KEY_QUEUE, queue.toString()).apply()
    return true
  }

  /** Returns the queued payloads as a JSON array string and clears the queue. */
  @Synchronized
  fun drain(context: Context): String {
    val json = prefs(context).getString(KEY_QUEUE, "[]") ?: "[]"
    prefs(context).edit().putString(KEY_QUEUE, "[]").apply()
    return json
  }

  private fun readQueue(context: Context): JSONArray {
    val raw = prefs(context).getString(KEY_QUEUE, "[]") ?: "[]"
    return try {
      JSONArray(raw)
    } catch (_: Exception) {
      JSONArray()
    }
  }
}
