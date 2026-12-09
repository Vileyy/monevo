package com.monevo.banknotification

import android.app.Notification
import android.os.Bundle
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.util.Log

/**
 * Receives notifications from banking apps (MB, VPBank, Techcombank, ...) that
 * the user allowed through Settings > Notification access.
 *
 * Only allowed packages are read (the allowlist is pushed from JS and persisted
 * in [BankNotificationStore]); everything else is ignored. Parsing amounts and
 * transaction direction stays in the JS layer so bank formats can be updated
 * without a native rebuild.
 */
class BankNotificationListenerService : NotificationListenerService() {
  override fun onNotificationPosted(sbn: StatusBarNotification?) {
    if (sbn == null) return

    try {
      if (sbn.packageName == packageName) return
      if (!BankNotificationStore.isPackageAllowed(applicationContext, sbn.packageName)) {
        return
      }

      val notification = sbn.notification ?: return
      if (notification.flags and Notification.FLAG_GROUP_SUMMARY != 0) return

      val extras = notification.extras ?: return
      val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty()
      val text = extractBody(extras)
      val subText = extras.getCharSequence(Notification.EXTRA_SUB_TEXT)?.toString().orEmpty()

      if (title.isBlank() && text.isBlank()) return

      val payload: Map<String, Any?> =
        mapOf(
          "packageName" to sbn.packageName,
          "title" to title,
          "text" to text,
          "subText" to subText,
          "timestamp" to sbn.postTime,
          "key" to sbn.key,
        )

      if (BankNotificationStore.enqueue(applicationContext, payload)) {
        BankNotificationBridge.emit(payload)
      }
    } catch (error: Exception) {
      Log.w(TAG, "Failed to process notification from ${sbn.packageName}", error)
    }
  }

  /**
   * Banking apps put the transaction description either in the big text style
   * (expanded notification) or in the compact text; messaging-style
   * notifications keep it in EXTRA_MESSAGES.
   */
  private fun extractBody(extras: Bundle): String {
    val bigText = extras.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString().orEmpty()
    if (bigText.isNotBlank()) return bigText

    val text = extras.getCharSequence(Notification.EXTRA_TEXT)?.toString().orEmpty()
    if (text.isNotBlank()) return text

    val messages = extras.getParcelableArray(Notification.EXTRA_MESSAGES)
    if (messages != null) {
      val parts = mutableListOf<String>()
      for (message in messages) {
        if (message is Bundle) {
          message.getCharSequence("text")?.toString()?.takeIf { it.isNotBlank() }?.let(parts::add)
        }
      }
      if (parts.isNotEmpty()) return parts.joinToString(" ")
    }

    return ""
  }

  private companion object {
    const val TAG = "BankNotificationService"
  }
}
