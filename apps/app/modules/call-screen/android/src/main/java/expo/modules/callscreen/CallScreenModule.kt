package expo.modules.callscreen

import android.app.KeyguardManager
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.Ringtone
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.provider.Settings
import android.view.WindowManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class CallScreenModule : Module() {
  // Kept so the sound isn't cut off when memory is cleaned up.
  private var sound: Ringtone? = null
  private val main = Handler(Looper.getMainLooper())

  private fun notifications(context: Context) =
    context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

  /** Otherwise the screen goes dark while it still rings. */
  private fun keepScreenOn(on: Boolean) {
    val window = appContext.currentActivity?.window ?: return
    if (on) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
  }

  override fun definition() = ModuleDefinition {
    Name("CallScreen")

    // Back to normal: the app hides behind the lock screen again.
    Function("leaveLockScreen") {
      appContext.currentActivity?.let { activity ->
        activity.runOnUiThread { LockScreen.show(activity, false) }
      }
    }

    Function("isPhoneLocked") {
      val context = appContext.reactContext
      val keyguard = context?.getSystemService(Context.KEYGUARD_SERVICE) as? KeyguardManager
      val power = context?.getSystemService(Context.POWER_SERVICE) as? PowerManager
      keyguard?.isKeyguardLocked == true || power?.isInteractive == false
    }

    Function("isScreenOff") {
      val power = appContext.reactContext?.getSystemService(Context.POWER_SERVICE) as? PowerManager
      power?.isInteractive == false
    }

    // Rings for this call, or keeps ringing if it already does. With the id of the call's
    // notification it goes on while the app is closed.
    Function("startRinging") { callId: String, notificationId: String? ->
      appContext.reactContext?.let { context ->
        main.post {
          if (notificationId == null) {
            Ringer.start(context, callId)
            RingService.stop()
            keepScreenOn(true)
          } else if (notifications(context).areNotificationsEnabled()) {
            Ringer.start(context, callId)
            RingService.start(context, notificationId.hashCode())
          }
        }
      }
      Unit
    }

    // Without a call id: whatever is ringing.
    Function("stopRinging") { callId: String? ->
      main.post {
        if (callId == null || callId == Ringer.callId) {
          Ringer.stop()
          keepScreenOn(false)
        }
      }
      Unit
    }

    // Plays a file from res/raw at the phone's notification volume.
    Function("playSound") { name: String ->
      appContext.reactContext?.let { context ->
        sound?.stop()
        sound = RingtoneManager.getRingtone(
          context,
          Uri.parse("android.resource://${context.packageName}/raw/$name")
        )?.apply {
          audioAttributes = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()
          play()
        }
      }
      Unit
    }

    // Android 14 and newer can withhold this from apps.
    Function("canShowOverLockScreen") {
      val context = appContext.reactContext
      if (Build.VERSION.SDK_INT < 34 || context == null) {
        true
      } else {
        notifications(context).canUseFullScreenIntent()
      }
    }

    Function("openLockScreenSettings") {
      if (Build.VERSION.SDK_INT >= 34) {
        appContext.currentActivity?.let { activity ->
          activity.startActivity(
            Intent(
              Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT,
              Uri.parse("package:${activity.packageName}")
            )
          )
        }
      }
    }
  }
}
