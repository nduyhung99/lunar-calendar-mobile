package expo.modules.lunarandroid

import android.app.DownloadManager
import android.content.Context
import android.net.Uri
import android.os.Environment
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class LunarAndroidModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("LunarAndroid")

    AsyncFunction("downloadApk") { url: String ->
      val uri = Uri.parse(url)
      require(uri.scheme == "https" && !uri.host.isNullOrEmpty() && uri.userInfo == null)
      val context = checkNotNull(appContext.reactContext)
      val manager = context.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
      val filename = "lunar-calendar-${System.currentTimeMillis()}.apk"
      val request = DownloadManager.Request(uri)
        .setTitle("Lịch Âm · APK")
        .setMimeType("application/vnd.android.package-archive")
        .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
        .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, filename)
      manager.enqueue(request)
      Unit
    }

    AsyncFunction("updateHomeWidget") {
      text: String, first: String, last: String, decorated: Boolean, language: String,
      transparency: Int, fontSize: Int, frameSize: Int ->
      LunarHomeWidget.updateAppearance(
        checkNotNull(appContext.reactContext), text, first, last, decorated, language,
        transparency, fontSize, frameSize,
      )
    }

    AsyncFunction("navigationBarInset") {
      val activity = appContext.currentActivity ?: return@AsyncFunction null
      val root = activity.window.decorView
      val insets = ViewCompat.getRootWindowInsets(root) ?: return@AsyncFunction null
      val bottom = insets.getInsetsIgnoringVisibility(WindowInsetsCompat.Type.navigationBars()).bottom
      bottom.toDouble() / activity.resources.displayMetrics.density
    }.runOnQueue(Queues.MAIN)
  }
}
