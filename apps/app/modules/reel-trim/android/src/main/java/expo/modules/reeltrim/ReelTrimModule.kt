package expo.modules.reeltrim

import android.content.Context
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Handler
import android.os.Looper
import androidx.annotation.OptIn
import androidx.media3.common.Effect
import androidx.media3.common.MediaItem
import androidx.media3.common.MimeTypes
import androidx.media3.common.util.UnstableApi
import androidx.media3.effect.Presentation
import androidx.media3.transformer.Composition
import androidx.media3.transformer.DefaultEncoderFactory
import androidx.media3.transformer.EditedMediaItem
import androidx.media3.transformer.Effects
import androidx.media3.transformer.ExportException
import androidx.media3.transformer.ExportResult
import androidx.media3.transformer.ProgressHolder
import androidx.media3.transformer.Transformer
import androidx.media3.transformer.VideoEncoderSettings
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

private const val MAX_SHORT_SIDE = 720
private const val BITRATE = 4_000_000
private const val PROGRESS_MS = 300L

@OptIn(UnstableApi::class)
class ReelTrimModule : Module() {
  // Transformer must be used from one thread that has a looper.
  private val main = Handler(Looper.getMainLooper())

  // Kept so it isn't cleaned up while it works.
  private var running: Transformer? = null

  override fun definition() = ModuleDefinition {
    Name("ReelTrim")

    Events("onProgress")

    AsyncFunction("trim") { uri: String, startMs: Double, endMs: Double, promise: Promise ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      val source = Uri.parse(uri)
      val height = outputHeight(context, source)

      // Only one reel is made at a time, so whatever is left here is old.
      val folder = File(context.cacheDir, "reels")
      folder.deleteRecursively()
      folder.mkdirs()
      val file = File(folder, "${System.currentTimeMillis()}.mp4")

      main.post {
        try {
          running?.cancel()
          start(context, source, startMs.toLong(), endMs.toLong(), height, file, promise)
        } catch (error: Exception) {
          running = null
          promise.reject("ERR_REEL_TRIM", error.message, error)
        }
      }
    }

    OnDestroy {
      main.post {
        running?.cancel()
        running = null
      }
    }
  }

  private fun start(
    context: Context,
    source: Uri,
    startMs: Long,
    endMs: Long,
    height: Int?,
    file: File,
    promise: Promise
  ) {
    val part = MediaItem.ClippingConfiguration.Builder()
      .setStartPositionMs(startMs)
      .setEndPositionMs(endMs)
      .build()
    val resize: List<Effect> = height?.let { listOf(Presentation.createForHeight(it)) } ?: emptyList()
    val item = EditedMediaItem.Builder(
      MediaItem.Builder().setUri(source).setClippingConfiguration(part).build()
    ).setEffects(Effects(emptyList(), resize)).build()

    val encoders = DefaultEncoderFactory.Builder(context)
      .setRequestedVideoEncoderSettings(VideoEncoderSettings.Builder().setBitrate(BITRATE).build())
      .build()
    val transformer = Transformer.Builder(context)
      .setVideoMimeType(MimeTypes.VIDEO_H264)
      .setAudioMimeType(MimeTypes.AUDIO_AAC)
      .setEncoderFactory(encoders)
      .addListener(object : Transformer.Listener {
        override fun onCompleted(composition: Composition, exportResult: ExportResult) {
          running = null
          promise.resolve(Uri.fromFile(file).toString())
        }

        override fun onError(
          composition: Composition,
          exportResult: ExportResult,
          exportException: ExportException
        ) {
          running = null
          file.delete()
          promise.reject("ERR_REEL_TRIM", exportException.errorCodeName, exportException)
        }
      })
      .build()
    running = transformer
    transformer.start(item, file.absolutePath)
    reportProgress(transformer)
  }

  private fun reportProgress(transformer: Transformer) {
    if (running !== transformer) return
    val holder = ProgressHolder()
    if (transformer.getProgress(holder) == Transformer.PROGRESS_STATE_AVAILABLE) {
      sendEvent("onProgress", mapOf("percent" to holder.progress))
    }
    main.postDelayed({ reportProgress(transformer) }, PROGRESS_MS)
  }

  /** The height that makes the shorter side 720, or null when it already fits. */
  private fun outputHeight(context: Context, source: Uri): Int? {
    val reader = MediaMetadataRetriever()
    try {
      reader.setDataSource(context, source)
      fun read(key: Int) = reader.extractMetadata(key)?.toIntOrNull() ?: 0
      var width = read(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH)
      var height = read(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT)
      if (read(MediaMetadataRetriever.METADATA_KEY_VIDEO_ROTATION) % 180 != 0) {
        width = height.also { height = width }
      }
      if (minOf(width, height) <= MAX_SHORT_SIDE) return null
      if (width >= height) return MAX_SHORT_SIDE
      // Encoders want even numbers.
      return (MAX_SHORT_SIDE.toLong() * height / width / 2 * 2).toInt()
    } finally {
      reader.release()
    }
  }
}
