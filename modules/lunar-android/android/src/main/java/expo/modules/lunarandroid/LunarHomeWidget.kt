package expo.modules.lunarandroid

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.net.Uri
import android.os.Bundle
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.TextPaint
import android.text.TextUtils
import android.text.style.RelativeSizeSpan
import android.util.TypedValue
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import android.view.View
import android.widget.RemoteViews
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.Calendar
import java.util.GregorianCalendar
import java.util.TimeZone
import kotlin.math.roundToInt

enum class LunarWidgetKind(val key: String, val width: Int, val height: Int, val layout: Int) {
  WIDE("calendarWide", 236, 130, R.layout.lunar_home_widget),
  SQUARE("calendarCompact", 110, 110, R.layout.lunar_home_widget),
  AGENDA("agenda", 236, 130, R.layout.lunar_widget_agenda),
  CLOCK("lunarClock", 236, 130, R.layout.lunar_widget_clock),
  HORIZONTAL("todayHorizontal", 110, 48, R.layout.lunar_widget_horizontal),
  VERTICAL("todayVertical", 48, 110, R.layout.lunar_widget_vertical),
}

class LunarSmallHomeWidget : LunarHomeWidget() {
  override val kind = LunarWidgetKind.SQUARE
}

class LunarAgendaHomeWidget : LunarHomeWidget() {
  override val kind = LunarWidgetKind.AGENDA
}

class LunarClockHomeWidget : LunarHomeWidget() {
  override val kind = LunarWidgetKind.CLOCK
}

class TodayHorizontalHomeWidget : LunarHomeWidget() {
  override val kind = LunarWidgetKind.HORIZONTAL
}

class TodayVerticalHomeWidget : LunarHomeWidget() {
  override val kind = LunarWidgetKind.VERTICAL
}

open class LunarHomeWidget : AppWidgetProvider() {
  protected open val kind = LunarWidgetKind.WIDE

  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    updateWidgets(context, manager, ids, kind)
    scheduleNextDay(context)
  }

  override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) {
    updateWidget(context, manager, id, kind, options)
  }

  override fun onReceive(context: Context, intent: Intent) {
    super.onReceive(context, intent)
    if (intent.action == dayChangedAction(context) || intent.action == Intent.ACTION_TIME_CHANGED) {
      refresh(context)
    }
  }

  override fun onDisabled(context: Context) {
    val manager = AppWidgetManager.getInstance(context)
    if (LunarWidgetKind.entries.any { widgetIds(context, manager, it).isNotEmpty() }) return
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

    fun updateAppearance(context: Context, files: File, settings: JSONObject) {
      for (kind in LunarWidgetKind.entries) {
        val appearance = settings.optJSONObject(kind.key)
          ?: settings.takeIf { kind.layout == R.layout.lunar_home_widget && it.has("textColor") }
          ?: continue
        saveAppearance(context, files, appearance, kind)
      }
      settings.optJSONArray("agendaEvents")?.let { events ->
        context.getSharedPreferences("$PREFS.${LunarWidgetKind.AGENDA.key}", Context.MODE_PRIVATE)
          .edit().putString("agendaEvents", events.toString()).apply()
      }
      refresh(context)
    }

    private fun saveAppearance(context: Context, files: File, settings: JSONObject, kind: LunarWidgetKind) {
      val uri = Uri.parse(settings.optString("photoUri"))
      val photoPath = uri.path?.takeIf { uri.scheme == "file" }?.let { path ->
        val photo = File(path).canonicalFile
        val directory = File(files, "calendar-backgrounds").canonicalFile
        photo.path.takeIf { photo.parentFile == directory && photo.name.endsWith(".jpg") && photo.isFile }
      }
      val legacyFrameSize = settings.optInt("frameSize", 100).coerceIn(80, 100)
      context.getSharedPreferences("$PREFS.${kind.key}", Context.MODE_PRIVATE).edit()
        .putInt("text", Color.parseColor(settings.getString("textColor")))
        .putInt("first", Color.parseColor(settings.getString("backgroundStart")))
        .putInt("last", Color.parseColor(settings.getString("backgroundEnd")))
        .putBoolean("decorated", settings.getBoolean("decorated"))
        .putBoolean("english", settings.getString("language") == "en")
        .putInt("transparency", settings.getInt("transparency").coerceIn(0, 100))
        .putInt("fontSize", settings.getInt("fontSize").coerceIn(75, 120))
        .putInt("frameWidth", settings.optInt("frameWidth", legacyFrameSize).coerceIn(60, 100))
        .putInt("frameHeight", settings.optInt("frameHeight", legacyFrameSize).coerceIn(60, 100))
        .putInt("contentSize", settings.optInt("contentSize", 100).coerceIn(65, 100))
        .putString("photo", photoPath)
        .putFloat("photoOverlayOpacity", settings.optDouble("photoOverlayOpacity", 0.0).coerceIn(0.0, 1.0).toFloat())
        .apply()
    }

    private fun refresh(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      var installed = false
      for (kind in LunarWidgetKind.entries) {
        val ids = widgetIds(context, manager, kind)
        if (ids.isEmpty()) continue
        installed = true
        updateWidgets(context, manager, ids, kind)
      }
      if (installed) scheduleNextDay(context)
    }

    private fun widgetIds(context: Context, manager: AppWidgetManager, kind: LunarWidgetKind): IntArray {
      val provider = when (kind) {
        LunarWidgetKind.WIDE -> LunarHomeWidget::class.java
        LunarWidgetKind.SQUARE -> LunarSmallHomeWidget::class.java
        LunarWidgetKind.CLOCK -> LunarClockHomeWidget::class.java
        LunarWidgetKind.AGENDA -> LunarAgendaHomeWidget::class.java
        LunarWidgetKind.HORIZONTAL -> TodayHorizontalHomeWidget::class.java
        LunarWidgetKind.VERTICAL -> TodayVerticalHomeWidget::class.java
      }
      return manager.getAppWidgetIds(ComponentName(context, provider))
    }

    private fun updateWidgets(context: Context, manager: AppWidgetManager, ids: IntArray, kind: LunarWidgetKind) {
      for (id in ids) updateWidget(context, manager, id, kind, manager.getAppWidgetOptions(id))
    }

    private fun updateWidget(context: Context, manager: AppWidgetManager, id: Int, kind: LunarWidgetKind, options: Bundle) {
      val columns = kind.layout == R.layout.lunar_home_widget
      val compact = kind == LunarWidgetKind.SQUARE
      val own = context.getSharedPreferences("$PREFS.${kind.key}", Context.MODE_PRIVATE)
      val prefs = if (columns && !own.contains("text")) context.getSharedPreferences(PREFS, Context.MODE_PRIVATE) else own
      val english = prefs.getBoolean("english", false)
      val ink = prefs.getInt("text", Color.WHITE)
      val first = prefs.getInt("first", Color.rgb(23, 66, 205))
      val last = prefs.getInt("last", Color.rgb(35, 93, 232))
      val decorated = prefs.getBoolean("decorated", first != last)
      val opacity = (100 - prefs.getInt("transparency", 0)) / 100f
      val fontScale = prefs.getInt("fontSize", 100) / 100f
      val legacyFrameSize = prefs.getInt("frameSize", 100).coerceIn(80, 100)
      val frameWidth = prefs.getInt("frameWidth", legacyFrameSize) / 100f
      val frameHeight = prefs.getInt("frameHeight", legacyFrameSize) / 100f
      // Older widget settings stored the content and background scales as a product.
      val legacyFrameScale = legacyFrameSize / 100f
      val previousContentSize = (prefs.getFloat("contentScale", legacyFrameScale) / legacyFrameScale * 100).roundToInt()
      val contentSize = prefs.getInt("contentSize", previousContentSize).coerceIn(65, 100)
      val contentScale = contentSize / 100f
      val stackLunar = contentSize < 90
      val now = GregorianCalendar(vietnam)
      val solarYear = now.get(Calendar.YEAR)
      val solarMonth = now.get(Calendar.MONTH) + 1
      val weekdays = if (english) weekdaysEN else weekdaysVI
      val monthLabel = if (english) "Month" else "Tháng"
      val yearLabel = if (english) "Year" else "Năm"
      val lunarLabel = if (english) "Lunar" else "Âm lịch"
      val encoded = if (kind == LunarWidgetKind.AGENDA) null else lunarData(context, now.timeInMillis)
      val views = RemoteViews(context.packageName, kind.layout)
      val screen = context.resources.displayMetrics
      val width = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH).takeIf { it > 18 }
        ?: kind.width
      val height = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT).takeIf { it > 18 }
        ?: kind.height
      val density = screen.density
      val horizontalInset = (((1f - contentScale) * width / 2f + 7f * contentScale) * density).roundToInt()
      val verticalInset = (((1f - contentScale) * height / 2f + 4f * contentScale) * density).roundToInt()
      val spacing = contentScale * fontScale.coerceAtMost(1f) * density
      val columnGap = (4f * spacing).roundToInt()
      views.setViewPadding(R.id.lunar_widget_contents, horizontalInset, verticalInset, horizontalInset, verticalInset)
      if (columns) {
        views.setViewPadding(R.id.lunar_widget_solar_column, 0, 0, columnGap, 0)
        views.setViewPadding(R.id.lunar_widget_lunar_column, columnGap, 0, 0, 0)
        views.setViewPadding(R.id.lunar_widget_rating, 0, (3f * spacing).roundToInt(), 0, 0)
      }

      val contentWidth = width * density - 2 * horizontalInset
      val columnWidth = (contentWidth - 2 * columnGap - density) / 2f
      val contentHeight = height * density - 2 * verticalInset
      val preferredScale = fontScale * contentScale
      val referenceHeight = when (kind) {
        LunarWidgetKind.SQUARE -> 88f
        LunarWidgetKind.CLOCK -> 97f
        LunarWidgetKind.AGENDA -> 105f
        LunarWidgetKind.HORIZONTAL -> 36f
        LunarWidgetKind.VERTICAL -> 92f
        LunarWidgetKind.WIDE -> 112f
      }
      val preferredHeight = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, referenceHeight * preferredScale, screen)
      val heightFit = (contentHeight / preferredHeight).coerceIn(0.1f, 1f)
      val textPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { typeface = Typeface.DEFAULT_BOLD }

      fun bind(viewId: Int, value: String, wideSize: Float = 12f, compactSize: Float = 10f) {
        if (viewId != R.id.lunar_widget_clock_value) views.setTextViewText(viewId, value)
        views.setTextColor(viewId, ink)
        val size = (if (compact) compactSize else wideSize) * preferredScale * heightFit
        textPaint.textSize = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, size, screen)
        val available = when {
          columns && viewId != R.id.lunar_widget_rating -> columnWidth
          kind == LunarWidgetKind.HORIZONTAL && viewId != R.id.lunar_widget_solar_day ->
            contentWidth - TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, 38f * preferredScale * heightFit, screen)
          else -> contentWidth
        }
        val longestLine = value.lineSequence().maxOf { textPaint.measureText(it) }.coerceAtLeast(1f)
        val widthFit = (available / longestLine).coerceIn(0.1f, 1f)
        views.setTextViewTextSize(viewId, TypedValue.COMPLEX_UNIT_PX, textPaint.textSize * widthFit)
      }
      val day = now.get(Calendar.DAY_OF_MONTH)
      val weekdayIndex = now.get(Calendar.DAY_OF_WEEK) - 1
      val lunarDay = (encoded ?: 0) and 31
      val lunarMonth = ((encoded ?: 0) shr 5) and 15
      val isLeap = ((encoded ?: 0) and (1 shl 9)) != 0
      val lunarYear = solarYear - (((encoded ?: 0) shr 10) and 1)
      val yearName = stems[(lunarYear + 6) % 10] + " " + branches[(lunarYear + 8) % 12]
      val halfStars = ((encoded ?: 0) shr 11) and 15
      val half = if (halfStars % 2 == 0) "" else if (english) ".5" else ",5"
      val rating = if (encoded == null) "" else "${ratingLabel(halfStars, english)} · ★ ${halfStars / 2}$half/5"
      val shortLunar = if (encoded == null) "—" else "$lunarDay/$lunarMonth" + if (isLeap) "*" else ""
      val leap = if (!isLeap) "" else if (english) " leap" else " nhuận"
      if (columns) {
        bind(R.id.lunar_widget_solar_month, "$monthLabel $solarMonth")
        bind(R.id.lunar_widget_solar_day, now.get(Calendar.DAY_OF_MONTH).toString(), 43f, 34f)
        bind(R.id.lunar_widget_weekday, weekdays[now.get(Calendar.DAY_OF_WEEK) - 1], 16f, 12f)
        bind(R.id.lunar_widget_solar_year, solarYear.toString())
        if (encoded != null) {
          val lunarHeader = when {
            stackLunar -> "$lunarLabel\n$monthLabel $lunarMonth$leap"
            compact -> "${if (english) "Lunar" else "Âm"} · $lunarMonth$leap"
            else -> "$lunarLabel · $monthLabel $lunarMonth$leap"
          }
          val lunarYearText = when {
            stackLunar -> "$yearLabel $yearName\n$lunarYear"
            compact -> "$yearName · $lunarYear"
            else -> "$yearLabel $yearName · $lunarYear"
          }
          bind(R.id.lunar_widget_lunar_month, lunarHeader, 11f)
          bind(R.id.lunar_widget_lunar_day, lunarDay.toString(), 24f, 23f)
          bind(R.id.lunar_widget_lunar_year, lunarYearText)
          bind(R.id.lunar_widget_rating, rating)
        } else {
          bind(R.id.lunar_widget_lunar_month, lunarLabel)
          bind(R.id.lunar_widget_lunar_day, "—")
          bind(R.id.lunar_widget_lunar_year, "")
          bind(R.id.lunar_widget_rating, "")
        }
        views.setInt(R.id.lunar_widget_divider, "setBackgroundColor", (ink and 0x00ffffff) or 0x55000000)
      } else {
        when (kind) {
          LunarWidgetKind.AGENDA -> bindAgenda(
            context, views, prefs.getString("agendaEvents", "[]") ?: "[]",
            now.timeInMillis, english, ink, preferredScale * heightFit, contentWidth,
          )
          LunarWidgetKind.CLOCK -> {
            bind(R.id.lunar_widget_clock_value, "88:88", 47f)
            bind(R.id.lunar_widget_solar_month, "${weekdays[weekdayIndex]} · $day/$solarMonth/$solarYear")
            val lunarDate = if (encoded == null) "—" else "$shortLunar/$lunarYear · $yearName"
            bind(R.id.lunar_widget_lunar_month, "$lunarLabel · $lunarDate")
            bind(R.id.lunar_widget_rating, rating)
          }
          LunarWidgetKind.HORIZONTAL -> {
            bind(R.id.lunar_widget_solar_day, day.toString(), 32f)
            bind(R.id.lunar_widget_weekday, weekdays[weekdayIndex], 11f)
            bind(R.id.lunar_widget_lunar_day, "$shortLunar $lunarLabel", 10f)
          }
          LunarWidgetKind.VERTICAL -> {
            val shortWeekday = if (english) weekdays[weekdayIndex].take(3) else if (weekdayIndex == 0) "CN" else "T${weekdayIndex + 1}"
            bind(R.id.lunar_widget_weekday, shortWeekday, 11f)
            bind(R.id.lunar_widget_solar_day, day.toString(), 35f)
            bind(R.id.lunar_widget_solar_month, "${if (english) "Month" else "thg"} $solarMonth", 10f)
            bind(R.id.lunar_widget_lunar_day, shortLunar, 16f)
            bind(R.id.lunar_widget_lunar_month, lunarLabel, 10f)
          }
          else -> Unit
        }
      }
      val photo = if (opacity > 0f) prefs.getString("photo", null)?.let(BitmapFactory::decodeFile) else null
      val photoOverlayOpacity = prefs.getFloat("photoOverlayOpacity", 0f)
      views.setImageViewBitmap(
        R.id.lunar_widget_background,
        background(first, last, ink, decorated, kind, opacity, frameWidth, frameHeight, photo, photoOverlayOpacity),
      )
      photo?.recycle()
      val target = if (kind == LunarWidgetKind.AGENDA) "agenda" else null
      launchIntent(context, target)?.let { views.setOnClickPendingIntent(R.id.lunar_widget_root, it) }
      manager.updateAppWidget(id, views)
    }

    private fun launchIntent(context: Context, target: String?): PendingIntent? {
      val launch = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: return null
      if (target != null) {
        launch.action = Intent.ACTION_VIEW
        launch.data = Uri.parse("lunar-calendar:///").buildUpon().appendQueryParameter("widgetEventDay", target).build()
        launch.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
      }
      return PendingIntent.getActivity(context, 0, launch, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    private fun bindAgenda(
      context: Context, views: RemoteViews, data: String, now: Long, english: Boolean, ink: Int, scale: Float,
      contentWidth: Float,
    ) {
      val rowIds = intArrayOf(R.id.lunar_agenda_row_1, R.id.lunar_agenda_row_2, R.id.lunar_agenda_row_3)
      val titleIds = intArrayOf(R.id.lunar_agenda_event_1, R.id.lunar_agenda_event_2, R.id.lunar_agenda_event_3)
      val countIds = intArrayOf(R.id.lunar_agenda_count_1, R.id.lunar_agenda_count_2, R.id.lunar_agenda_count_3)
      val today = Math.floorDiv(now + VIETNAM_OFFSET, DAY_MILLIS)
      val events = runCatching { JSONArray(data) }.getOrElse { JSONArray() }
      val screen = context.resources.displayMetrics
      val paint = TextPaint(Paint.ANTI_ALIAS_FLAG)
      fun textSize(size: Float) = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, size * scale, screen)
      fun bind(id: Int, text: CharSequence, size: Float) {
        views.setTextViewText(id, text)
        views.setTextColor(id, ink)
        views.setTextViewTextSize(id, TypedValue.COMPLEX_UNIT_SP, size * scale)
      }
      bind(R.id.lunar_agenda_heading, if (english) "Upcoming events" else "Sự kiện sắp tới", 16f)
      bind(R.id.lunar_agenda_empty, if (english) "No upcoming events" else "Chưa có sự kiện sắp tới", 12f)
      var row = 0
      for (i in 0 until events.length()) {
        val event = events.optJSONObject(i) ?: continue
        val days = event.optLong("day", today - 1) - today
        if (days < 0) continue
        val countdown = when (days) {
          0L -> if (english) "Today" else "Hôm nay"
          1L -> if (english) "Tomorrow" else "Ngày mai"
          else -> if (english) "In $days days" else "Còn $days ngày"
        }
        val date = event.optString("date")
        val dateLabel = " · " + date.split('-').asReversed().joinToString("/")
        val (calendarMark, calendarLabel) = when (event.optString("calendar")) {
          "lunar" -> "☾ " to if (english) "Lunar calendar" else "Âm lịch"
          "solar" -> "☀︎ " to if (english) "Gregorian calendar" else "Dương lịch"
          else -> "" to ""
        }
        val eventTitle = event.optString("title")
        paint.typeface = Typeface.DEFAULT
        paint.textSize = textSize(11f)
        val countdownWidth = paint.measureText(countdown) + 7f * screen.density
        paint.typeface = Typeface.DEFAULT_BOLD
        paint.textSize = textSize(13f) * (10f / 13f)
        val dateWidth = paint.measureText(dateLabel)
        paint.textSize = textSize(13f)
        val title = TextUtils.ellipsize(calendarMark + eventTitle, paint,
          (contentWidth - countdownWidth - dateWidth).coerceAtLeast(0f), TextUtils.TruncateAt.END)
        val label = SpannableStringBuilder(title).append(dateLabel)
        label.setSpan(RelativeSizeSpan(10f / 13f), title.length, label.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
        bind(titleIds[row], label, 13f)
        views.setContentDescription(titleIds[row], listOf(calendarLabel, eventTitle).filter { it.isNotEmpty() }.joinToString(", ") + dateLabel)
        bind(countIds[row], countdown, 11f)
        views.setViewVisibility(rowIds[row], View.VISIBLE)
        launchIntent(context, date)?.let { views.setOnClickPendingIntent(rowIds[row], it) }
        row++
        if (row == rowIds.size) break
      }
      for (i in row until rowIds.size) views.setViewVisibility(rowIds[i], View.GONE)
      views.setViewVisibility(R.id.lunar_agenda_empty, if (row == 0) View.VISIBLE else View.GONE)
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
      halfStars > 0 -> if (english) "Less favorable" else "Khá xấu"
      else -> if (english) "Unfavorable" else "Xấu"
    }

    private fun background(
      first: Int, last: Int, ink: Int, decorated: Boolean, kind: LunarWidgetKind, opacity: Float, frameWidth: Float, frameHeight: Float,
      photo: Bitmap?, photoOverlayOpacity: Float,
    ): Bitmap {
      val width = when (kind) {
        LunarWidgetKind.WIDE, LunarWidgetKind.CLOCK, LunarWidgetKind.AGENDA -> 320
        LunarWidgetKind.VERTICAL -> 84
        else -> 168
      }
      val height = if (kind == LunarWidgetKind.HORIZONTAL) 84 else 168
      val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
      if (opacity == 0f) return bitmap
      val canvas = Canvas(bitmap)
      canvas.scale(frameWidth, frameHeight, width / 2f, height / 2f)
      canvas.saveLayerAlpha(0f, 0f, width.toFloat(), height.toFloat(), (opacity * 255).toInt())
      val paint = Paint(Paint.ANTI_ALIAS_FLAG)
      val bounds = Path().apply {
        addRoundRect(0f, 0f, width.toFloat(), height.toFloat(), 18f, 18f, Path.Direction.CW)
      }
      val gradient = if (first == last) null else
        LinearGradient(0f, 0f, width.toFloat(), height.toFloat(), first, last, Shader.TileMode.CLAMP)
      paint.color = first
      paint.shader = gradient
      canvas.drawPath(bounds, paint)
      if (photo != null) {
        canvas.clipPath(bounds)
        val scale = maxOf(width.toFloat() / photo.width, height.toFloat() / photo.height)
        val horizontal = (width - photo.width * scale) / 2f
        val vertical = (height - photo.height * scale) / 2f
        paint.shader = null
        paint.alpha = 255
        paint.isFilterBitmap = true
        canvas.drawBitmap(photo, null, RectF(horizontal, vertical, width - horizontal, height - vertical), paint)
        if (photoOverlayOpacity > 0f) {
          paint.shader = gradient
          paint.color = first
          paint.alpha = (photoOverlayOpacity * 255).toInt()
          canvas.drawPath(bounds, paint)
        }
      }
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
      canvas.restore()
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
