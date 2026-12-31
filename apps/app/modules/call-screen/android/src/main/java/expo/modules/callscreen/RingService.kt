package expo.modules.callscreen

import android.app.Notification
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.util.Log

/**
 * Keeps the ringing alive while MehfilAdda is closed; Android soon freezes apps without
 * a service. It adopts the call notification that is already showing, so there is one.
 */
class RingService : Service() {
  private var lastStart = 0

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val (id, notification) = adopted ?: run {
      stopSelf()
      return START_NOT_STICKY
    }
    running = this
    lastStart = startId
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        startForeground(id, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_PHONE_CALL)
      } else {
        startForeground(id, notification)
      }
    } catch (error: Exception) {
      Log.w(TAG, "Ringing without a service", error)
      stopSelf()
      return START_NOT_STICKY
    }
    // The call ended while this was starting.
    if (!wanted) end()
    return START_NOT_STICKY
  }

  private fun end() {
    stopForeground(STOP_FOREGROUND_REMOVE)
    // Not if the next call is already starting it again.
    stopSelf(lastStart)
  }

  override fun onDestroy() {
    if (running === this) running = null
    super.onDestroy()
  }

  companion object {
    private const val TAG = "MehfilAddaRing"
    private const val TRIES = 10
    private const val TRY_MS = 100L

    private val main = Handler(Looper.getMainLooper())
    private var running: RingService? = null
    private var adopted: Pair<Int, Notification>? = null
    private var wanted = false

    /** @param id the notification's number, which notify-kit makes from its text id. */
    fun start(context: Context, id: Int) {
      if (wanted) return
      wanted = true
      adopt(context.applicationContext, id, TRIES)
    }

    // A notification takes a moment to appear in Android's list.
    private fun adopt(context: Context, id: Int, tries: Int) {
      if (!wanted) return
      val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      val shown = runCatching { manager.activeNotifications.find { it.id == id } }.getOrNull()
      if (shown == null) {
        if (tries > 0) main.postDelayed({ adopt(context, id, tries - 1) }, TRY_MS) else wanted = false
        return
      }
      adopted = id to shown.notification
      try {
        val intent = Intent(context, RingService::class.java)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          context.startForegroundService(intent)
        } else {
          context.startService(intent)
        }
      } catch (error: Exception) {
        // Android refuses this in rare cases. It still rings, for as long as it is let.
        Log.w(TAG, "Ringing without a service", error)
        wanted = false
      }
    }

    /** Also takes the notification away, which can't be cancelled while a service holds it. */
    fun stop() {
      wanted = false
      // If it is still starting, it ends itself: stopping it now would crash the app.
      running?.end()
    }
  }
}
