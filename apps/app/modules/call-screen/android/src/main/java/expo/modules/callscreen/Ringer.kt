package expo.modules.callscreen

import android.annotation.SuppressLint
import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.Ringtone
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.provider.Settings

/**
 * Plays the phone's ringtone for an incoming call, at the ring volume. A notification's
 * own sound won't do: Android silences it as soon as the person touches the phone, or
 * when another notification arrives. Use from the main thread only.
 */
internal object Ringer {
  private const val RING_MS = 45_000L
  private const val CHECK_MS = 1_000L
  private val VIBRATION = longArrayOf(0, 800, 700)

  private val main = Handler(Looper.getMainLooper())
  private val attributes = AudioAttributes.Builder()
    .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
    .build()

  /** The call that is ringing now. */
  var callId: String? = null
    private set

  private var tone: Ringtone? = null
  private var vibrator: Vibrator? = null
  private var wakeLock: PowerManager.WakeLock? = null
  private var releaseFocus: (() -> Unit)? = null
  private var timeout: Runnable? = null

  // Starts the sound again if anything stopped it. Also what loops it before Android 9.
  private val keepPlaying = object : Runnable {
    override fun run() {
      val current = tone ?: return
      runCatching { if (!current.isPlaying) current.play() }
      main.postDelayed(this, CHECK_MS)
    }
  }

  fun start(context: Context, call: String) {
    if (callId == call) return
    stop()
    callId = call

    val app = context.applicationContext
    runCatching {
      val power = app.getSystemService(Context.POWER_SERVICE) as PowerManager
      wakeLock = power.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "mehfiladda:ringing")
        .apply { acquire(RING_MS + 5_000) }
    }

    val audio = app.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    // Someone in a normal phone call only feels it.
    val free = audio.mode == AudioManager.MODE_NORMAL || audio.mode == AudioManager.MODE_RINGTONE
    if (audio.ringerMode == AudioManager.RINGER_MODE_NORMAL && free) {
      runCatching { takeFocus(audio) }
      runCatching {
        tone = openTone(app)?.apply {
          audioAttributes = attributes
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) isLooping = true
        }
        keepPlaying.run()
      }
    }
    if (audio.ringerMode != AudioManager.RINGER_MODE_SILENT) runCatching { vibrate(app) }

    // In case nobody tells this phone that the call is over.
    timeout = Runnable { stop() }.also { main.postDelayed(it, RING_MS) }
  }

  fun stop() {
    callId = null
    main.removeCallbacks(keepPlaying)
    timeout?.let { main.removeCallbacks(it) }
    timeout = null
    runCatching { tone?.stop() }
    tone = null
    runCatching { vibrator?.cancel() }
    vibrator = null
    runCatching { releaseFocus?.invoke() }
    releaseFocus = null
    runCatching { wakeLock?.takeIf { it.isHeld }?.release() }
    wakeLock = null
    RingService.stop()
  }

  private fun openTone(context: Context): Ringtone? =
    RingtoneManager.getRingtone(context, Settings.System.DEFAULT_RINGTONE_URI)
      ?: RingtoneManager.getRingtone(
        context,
        Uri.parse("android.resource://${context.packageName}/raw/ringtone")
      )

  /** Pauses music while it rings. */
  private fun takeFocus(audio: AudioManager) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val request = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
        .setAudioAttributes(attributes)
        .build()
      audio.requestAudioFocus(request)
      releaseFocus = { audio.abandonAudioFocusRequest(request) }
    } else {
      val ignore = AudioManager.OnAudioFocusChangeListener { }
      @Suppress("DEPRECATION")
      audio.requestAudioFocus(ignore, AudioManager.STREAM_RING, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
      @Suppress("DEPRECATION")
      releaseFocus = { audio.abandonAudioFocus(ignore) }
    }
  }

  @SuppressLint("MissingPermission")
  @Suppress("DEPRECATION")
  private fun vibrate(context: Context) {
    val motor = context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator ?: return
    if (!motor.hasVibrator()) return
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      motor.vibrate(VibrationEffect.createWaveform(VIBRATION, 0), attributes)
    } else {
      motor.vibrate(VIBRATION, 0, attributes)
    }
    vibrator = motor
  }
}
