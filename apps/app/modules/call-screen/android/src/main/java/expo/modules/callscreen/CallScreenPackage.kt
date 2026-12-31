package expo.modules.callscreen

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import expo.modules.core.interfaces.Package
import expo.modules.core.interfaces.ReactActivityLifecycleListener
import java.lang.ref.WeakReference

/** Lets the app appear over the lock screen, but only when an incoming call opened it. */
internal object LockScreen {
  fun show(activity: Activity, visible: Boolean) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
      activity.setShowWhenLocked(visible)
      activity.setTurnScreenOn(visible)
    } else {
      @Suppress("DEPRECATION")
      val flags = WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
        WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
      if (visible) activity.window.addFlags(flags) else activity.window.clearFlags(flags)
    }
    // Otherwise the locked phone's screen goes dark after a few seconds of ringing.
    val awake = WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
    if (visible) activity.window.addFlags(awake) else activity.window.clearFlags(awake)
  }

  /** The incoming-call notification sets this extra on its full-screen launch only. */
  fun isIncomingCall(intent: Intent?): Boolean =
    intent?.getStringExtra("mainComponent") == "incoming-call"
}

class CallScreenPackage : Package {
  override fun createReactActivityLifecycleListeners(activityContext: Context): List<ReactActivityLifecycleListener> =
    listOf(object : ReactActivityLifecycleListener {
      private var activity = WeakReference<Activity>(null)

      override fun onCreate(activity: Activity, savedInstanceState: Bundle?) {
        this.activity = WeakReference(activity)
        // Not when Android recreates the screen later from the same old intent.
        if (savedInstanceState == null && LockScreen.isIncomingCall(activity.intent)) {
          LockScreen.show(activity, true)
        }
      }

      override fun onNewIntent(intent: Intent): Boolean {
        if (LockScreen.isIncomingCall(intent)) {
          activity.get()?.let { LockScreen.show(it, true) }
        }
        return false
      }
    })
}
