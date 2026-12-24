package expo.modules.callscreen

import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class CallScreenModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("CallScreen")

    // Back to normal: the app hides behind the lock screen again.
    Function("leaveLockScreen") {
      appContext.currentActivity?.let { activity ->
        activity.runOnUiThread { LockScreen.show(activity, false) }
      }
    }

    // Android 14 and newer can withhold this from apps.
    Function("canShowOverLockScreen") {
      val context = appContext.reactContext
      if (Build.VERSION.SDK_INT < 34 || context == null) {
        true
      } else {
        (context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager)
          .canUseFullScreenIntent()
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
