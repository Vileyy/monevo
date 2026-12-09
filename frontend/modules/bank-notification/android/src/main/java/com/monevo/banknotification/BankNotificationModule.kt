package com.monevo.banknotification

import android.content.Context
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * JS-facing half of the bank notification listener.
 *
 * Contract used by `src/features/bank-sync/services/notificationListener.ts`:
 * - `isPermissionGrantedAsync()`         -> notification access granted?
 * - `consumeQueuedNotificationsAsync()`  -> JSON array of payloads captured while the app was closed
 * - `setAllowedPackagesAsync(packages)`  -> persist the banking app allowlist
 * - event `onBankNotification`           -> realtime payloads while the app is running
 */
class BankNotificationModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private var bridgeListener: ((Map<String, Any?>) -> Unit)? = null

  override fun definition() = ModuleDefinition {
    Name("BankNotification")

    AsyncFunction("isPermissionGrantedAsync") {
      BankNotificationPermission.isGranted(context)
    }

    AsyncFunction("consumeQueuedNotificationsAsync") {
      BankNotificationStore.drain(context)
    }

    AsyncFunction("setAllowedPackagesAsync") { packages: List<String> ->
      BankNotificationStore.setAllowedPackages(context, packages)
    }

    Events("onBankNotification")

    OnStartObserving("onBankNotification") {
      val listener: (Map<String, Any?>) -> Unit = { payload ->
        sendEvent("onBankNotification", payload)
      }
      bridgeListener = listener
      BankNotificationBridge.addListener(listener)
    }

    OnStopObserving("onBankNotification") {
      bridgeListener?.let(BankNotificationBridge::removeListener)
      bridgeListener = null
    }
  }
}
