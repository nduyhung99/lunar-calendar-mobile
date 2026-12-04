package expo.modules.lunarandroid

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Shader
import android.util.TypedValue
import android.widget.RemoteViews
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.Calendar
import java.util.GregorianCalendar
import java.util.TimeZone

class LunarSmallHomeWidget : LunarHomeWidget() {
  override val compact = true
}

open class LunarHomeWidget : AppWidgetProvider() {
  protected open val compact = false

  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    updateWidgets(context, manager, ids, compact)
    scheduleNextDay(context)
  }

  override fun onReceive(context: Context, intent: Intent) {
    super.onReceive(context, intent)
    if (intent.action == dayChangedAction(context) || intent.action == Intent.ACTION_TIME_CHANGED) {
      refresh(context)
    }
  }

  override fun onDisabled(context: Context) {
    val manager = AppWidgetManager.getInstance(context)
    if (widgetIds(context, manager, false).isNotEmpty() || widgetIds(context, manager, true).isNotEmpty()) return
    val alarms = context.getSystemService(AlarmManager::class.java)
    alarms?.cancel(dayChangedIntent(context))
  }

  companion object {
    private const val PREFS = "lunar_home_widget"
    private const val DAY_MILLIS = 86_400_000L
    private const val VIETNAM_OFFSET = 7 * 3_600_000L
    private val vietnam = TimeZone.getTimeZone("GMT+07:00")
    private val stems = listOf("Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý")
    private val branches = listOf("Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi")
    private val weekdaysVI = listOf("Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy")
    private val weekdaysEN = listOf("Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday")

    fun updateAppearance(context: Context, text: String, first: String, last: String, decorated: Boolean, language: String) {
      context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
        .putInt("text", Color.parseColor(text))
        .putInt("first", Color.parseColor(first))
        .putInt("last", Color.parseColor(last))
        .putBoolean("decorated", decorated)
        .putBoolean("english", language == "en")
        .apply()
      refresh(context)
    }

    private fun refresh(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      val wideIds = widgetIds(context, manager, false)
      val smallIds = widgetIds(context, manager, true)
      if (wideIds.isEmpty() && smallIds.isEmpty()) return
      updateWidgets(context, manager, wideIds, false)
      updateWidgets(context, manager, smallIds, true)
      scheduleNextDay(context)
    }

    private fun widgetIds(context: Context, manager: AppWidgetManager, compact: Boolean): IntArray {
      val provider = if (compact) LunarSmallHomeWidget::class.java else LunarHomeWidget::class.java
      return manager.getAppWidgetIds(ComponentName(context, provider))
    }

    private fun updateWidgets(context: Context, manager: AppWidgetManager, ids: IntArray, compact: Boolean) {
      if (ids.isEmpty()) return
      val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      val english = prefs.getBoolean("english", false)
      val ink = prefs.getInt("text", Color.WHITE)
      val first = prefs.getInt("first", Color.rgb(23, 66, 205))
      val last = prefs.getInt("last", Color.rgb(35, 93, 232))
      val decorated = prefs.getBoolean("decorated", first != last)
      val now = GregorianCalendar(vietnam)
      val solarYear = now.get(Calendar.YEAR)
      val solarMonth = now.get(Calendar.MONTH) + 1
      val weekdays = if (english) weekdaysEN else weekdaysVI
      val monthLabel = if (english) "Month" else "Tháng"
      val yearLabel = if (english) "Year" else "Năm"
      val lunarLabel = if (english) "Lunar" else "Âm lịch"
      val encoded = lunarData(context, now.timeInMillis)
      val views = RemoteViews(context.packageName, R.layout.lunar_home_widget)
      fun bind(id: Int, value: String, compactSize: Float = 10f) {
        views.setTextViewText(id, value)
        views.setTextColor(id, ink)
        if (compact) views.setTextViewTextSize(id, TypedValue.COMPLEX_UNIT_SP, compactSize)
      }
      bind(R.id.lunar_widget_solar_month, "$monthLabel $solarMonth")
      bind(R.id.lunar_widget_solar_day, now.get(Calendar.DAY_OF_MONTH).toString(), 34f)
      bind(R.id.lunar_widget_weekday, weekdays[now.get(Calendar.DAY_OF_WEEK) - 1], 12f)
      bind(R.id.lunar_widget_solar_year, solarYear.toString())
      if (encoded != null) {
        val lunarDay = encoded and 31
        val lunarMonth = (encoded shr 5) and 15
        val leap = if ((encoded and (1 shl 9)) == 0) "" else if (english) " leap" else " nhuận"
        val lunarYear = solarYear - ((encoded shr 10) and 1)
        val yearName = stems[(lunarYear + 6) % 10] + " " + branches[(lunarYear + 8) % 12]
        val halfStars = (encoded shr 11) and 15
        val half = if (halfStars % 2 == 0) "" else if (english) ".5" else ",5"
        val lunarHeader = if (compact) "${if (english) "Lunar" else "Âm"} · $lunarMonth$leap"
          else "$lunarLabel · $monthLabel $lunarMonth$leap"
        bind(R.id.lunar_widget_lunar_month, lunarHeader)
        bind(R.id.lunar_widget_lunar_day, lunarDay.toString(), 23f)
        bind(R.id.lunar_widget_lunar_year, if (compact) "$yearName · $lunarYear" else "$yearLabel $yearName · $lunarYear")
        bind(R.id.lunar_widget_rating, ratingLabel(halfStars, english))
        bind(R.id.lunar_widget_score, "★ ${halfStars / 2}$half/5")
      } else {
        bind(R.id.lunar_widget_lunar_month, lunarLabel)
        bind(R.id.lunar_widget_lunar_day, "—")
        bind(R.id.lunar_widget_lunar_year, "")
        bind(R.id.lunar_widget_rating, "")
        bind(R.id.lunar_widget_score, "")
      }
      views.setInt(R.id.lunar_widget_divider, "setBackgroundColor", (ink and 0x00ffffff) or 0x55000000)
      views.setImageViewBitmap(R.id.lunar_widget_background, background(first, last, ink, decorated, compact))
      context.packageManager.getLaunchIntentForPackage(context.packageName)?.let { launch ->
        views.setOnClickPendingIntent(R.id.lunar_widget_root, PendingIntent.getActivity(
          context, 0, launch, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        ))
      }
      manager.updateAppWidget(ids, views)
    }

    private fun lunarData(context: Context, now: Long): Int? {
      val bytes = context.resources.openRawResource(R.raw.lunar_widget_days).use { it.readBytes() }
      val table = ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN)
      val day = Math.floorDiv(now + VIETNAM_OFFSET, DAY_MILLIS) - table.getInt(0)
      if (day < 0 || day >= (bytes.size - 4) / 2) return null
      return table.getShort(4 + day.toInt() * 2).toInt() and 0xffff
    }

    private fun ratingLabel(halfStars: Int, english: Boolean) = when {
      halfStars >= 9 -> if (english) "Very favorable" else "Rất tốt"
      halfStars >= 6 -> if (english) "Fairly favorable" else "Khá tốt"
      halfStars > 0 -> if (english) "Less favorable" else "Kém tốt"
      else -> if (english) "Unfavorable" else "Không tốt"
    }

    private fun background(first: Int, last: Int, ink: Int, decorated: Boolean, compact: Boolean): Bitmap {
      val width = if (compact) 168 else 320
      val height = 168
      val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
      val canvas = Canvas(bitmap)
      val paint = Paint(Paint.ANTI_ALIAS_FLAG)
      val bounds = Path().apply {
        addRoundRect(0f, 0f, width.toFloat(), height.toFloat(), 18f, 18f, Path.Direction.CW)
      }
      if (first == last) {
        paint.color = first
      } else {
        paint.shader = LinearGradient(0f, 0f, width.toFloat(), height.toFloat(), first, last, Shader.TileMode.CLAMP)
      }
      canvas.drawPath(bounds, paint)
      if (decorated) {
        canvas.clipPath(bounds)
        val x = width - 23f
        paint.shader = null
        paint.color = (ink and 0x00ffffff) or 0x26000000
        canvas.drawCircle(x, 24f, 51f, paint)
        paint.style = Paint.Style.STROKE
        paint.strokeWidth = 1.3f
        canvas.drawCircle(x, 24f, 75f, paint)
        canvas.drawCircle(x, 24f, 51f, paint)
        val moon = Path().apply { addCircle(x - 7f, 25f, 12f, Path.Direction.CW) }
        val cutout = Path().apply { addCircle(x - 2f, 20f, 11f, Path.Direction.CW) }
        moon.op(cutout, Path.Op.DIFFERENCE)
        paint.color = (ink and 0x00ffffff) or 0x52000000
        paint.strokeWidth = 2f
        canvas.drawPath(moon, paint)
      }
      return bitmap
    }

    private fun dayChangedAction(context: Context) = "${context.packageName}.LUNAR_WIDGET_DATE_CHANGED"

    private fun dayChangedIntent(context: Context): PendingIntent = PendingIntent.getBroadcast(
      context, 0, Intent(context, LunarHomeWidget::class.java).setAction(dayChangedAction(context)),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    private fun scheduleNextDay(context: Context) {
      val next = GregorianCalendar(vietnam).apply {
        add(Calendar.DAY_OF_MONTH, 1)
        set(Calendar.HOUR_OF_DAY, 0)
        set(Calendar.MINUTE, 0)
        set(Calendar.SECOND, 0)
        set(Calendar.MILLISECOND, 0)
      }
      context.getSystemService(AlarmManager::class.java)
        ?.setAndAllowWhileIdle(AlarmManager.RTC, next.timeInMillis, dayChangedIntent(context))
    }
  }
}
