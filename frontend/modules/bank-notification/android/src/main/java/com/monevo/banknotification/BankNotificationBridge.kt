package com.monevo.banknotification

import java.util.concurrent.CopyOnWriteArrayList

/**
 * In-process bridge between [BankNotificationListenerService] (which may run
 * while the React Native runtime is alive) and [BankNotificationModule].
 *
 * Notifications posted while the app is in the background are persisted by
 * [BankNotificationStore] and drained on the next app start, so this bridge is
 * only responsible for realtime delivery to the JS layer.
 */
object BankNotificationBridge {
  private val listeners =
    CopyOnWriteArrayList<(Map<String, Any?>) -> Unit>()

  fun addListener(listener: (Map<String, Any?>) -> Unit) {
    listeners.add(listener)
  }

  fun removeListener(listener: (Map<String, Any?>) -> Unit) {
    listeners.remove(listener)
  }

  fun emit(payload: Map<String, Any?>) {
    for (listener in listeners) {
      try {
        listener(payload)
      } catch (_: Exception) {
        // A broken JS listener must never crash the notification service.
      }
    }
  }
}
