package com.monevo.banknotification

import android.content.ComponentName
import android.content.Context
import android.provider.Settings

/** Reads the system "Notification access" state for this app's listener service. */
object BankNotificationPermission {
  fun isGranted(context: Context): Boolean {
    val enabled =
      Settings.Secure.getString(
        context.contentResolver,
        "enabled_notification_listeners",
      ) ?: return false

    val component =
      ComponentName(context, BankNotificationListenerService::class.java)

    return enabled
      .split(":")
      .mapNotNull { ComponentName.unflattenFromString(it) }
      .any { it == component }
  }
}
