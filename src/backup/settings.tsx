import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useDayNotes } from '../calendar/day-notes';
import { formatDate, todayInVietnam } from '../calendar/lunar';
import { CalendarDialog } from '../ui/calendar-dialog';
import { ActionButton, Surface } from '../ui/primitives';
import { radius } from '../ui/shape';
import { useAppTheme } from '../ui/theme';
import { pickBackup } from './files';
import { BackupError, parseBackup, type BackupErrorCode, type CalendarBackup, type EventConflictPolicy } from './format';
import { exportCalendarBackup, previewCalendarRestore, restoreCalendarBackup } from './service';

type Counts = { added: number; updated: number; duplicates: number };
type Preview = { backup: CalendarBackup; added: number; newer: number; duplicates: number };
type Feedback = 'exported' | Counts | null;

export function BackupSettings() {
  const { colors, t } = useAppTheme();
  const { reminderStatus, enableReminders } = useDayNotes();
  const active = useRef(false);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [policy, setPolicy] = useState<EventConflictPolicy>('keep-local');
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [error, setError] = useState<BackupErrorCode | 'export' | 'read' | 'restore' | null>(null);
  const title = t('Sao lưu và khôi phục', 'Backup and restore');
  const conflicts = t('Khi trùng sự kiện', 'For matching events');
  const updates = policy === 'prefer-recent' ? preview?.newer ?? 0 : 0;

  async function run(fallback: 'export' | 'read' | 'restore', work: () => Promise<void>) {
    if (active.current) return;
    active.current = true;
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      await work();
    } catch (cause) {
      setError(cause instanceof BackupError ? cause.code : fallback);
    } finally {
      active.current = false;
      setBusy(false);
    }
  }

  function chooseBackup() {
    void run('read', async () => {
      const raw = await pickBackup();
      if (raw === null) return;
      const backup = parseBackup(raw);
      const counts = await previewCalendarRestore(backup);
      setPolicy('keep-local');
      setPreview({ backup, ...counts });
    });
  }

  function confirmRestore() {
    if (!preview) return;
    void run('restore', async () => {
      const result = await restoreCalendarBackup(preview.backup, policy);
      setPreview(null);
      setFeedback(result);
    });
  }

  function closePreview() {
    setPreview(null);
    setError(null);
  }

  const errors = {
    invalid: t('Tệp không đúng định dạng sao lưu của Lịch Âm.', 'This file is not a valid Lunar Calendar backup.'),
    version: t('Phiên bản tệp sao lưu chưa được hỗ trợ.', 'This backup version is not supported.'),
    size: t('Tệp sao lưu vượt quá 24 MB.', 'The backup exceeds 24 MB.'),
    image: t('Không thể đọc một ảnh nền trong bản sao lưu.', 'A background image could not be read.'),
    export: t('Không thể xuất bản sao lưu. Vui lòng thử lại.', 'Could not export the backup. Try again.'),
    read: t('Không thể đọc tệp sao lưu.', 'Could not read the backup file.'),
    restore: t('Khôi phục chưa hoàn tất. Vui lòng thử lại hoặc mở lại ứng dụng.', 'Restore did not complete. Try again or reopen the app.'),
  };
  const errorMessage = error && (
    <Text accessibilityRole="alert" style={[styles.detail, { color: colors.error }]}>{errors[error]}</Text>
  );

  return (
    <Surface style={styles.card}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.detail, { color: colors.muted }]}>
        {t('Lưu sự kiện, lời nhắc, cài đặt widget và ảnh nền vào một tệp để chuyển sang máy khác.',
          'Save events, reminders, widget settings and background photos to a file you can move to another device.')}
      </Text>
      <View style={styles.actions}>
        <ActionButton icon="download-outline" label={t('Xuất bản sao lưu', 'Export backup')} disabled={busy}
          onPress={() => { void run('export', async () => { await exportCalendarBackup(); setFeedback('exported'); }); }} />
        <ActionButton icon="folder-open-outline" label={t('Khôi phục từ tệp', 'Restore from file')} disabled={busy}
          onPress={chooseBackup} />
      </View>
      {!preview && errorMessage}
      {feedback === 'exported' && (
        <Text accessibilityLiveRegion="polite" style={[styles.detail, { color: colors.text }]}>
          {t('Đã tạo tệp sao lưu.', 'Backup file created.')}
        </Text>
      )}
      {feedback && typeof feedback !== 'string' && (
        <View accessibilityLiveRegion="polite" style={styles.summary}>
          <Text style={[styles.detail, { color: colors.text }]}>
            {t(`Đã khôi phục · ${feedback.added} sự kiện mới · ${feedback.updated} đã cập nhật · ${feedback.duplicates} sự kiện trùng giữ bản trên máy.`,
              `Restored · ${feedback.added} new events · ${feedback.updated} updated · ${feedback.duplicates} matches kept on this device.`)}
          </Text>
          {reminderStatus === 'syncing' && <Text style={[styles.detail, { color: colors.muted }]}>
            {t('Đang cập nhật lời nhắc…', 'Updating reminders…')}
          </Text>}
          {reminderStatus === 'permission' && <>
            <Text style={[styles.detail, { color: colors.muted }]}>
              {t('Bật thông báo để đồng bộ lời nhắc.', 'Enable notifications to sync reminders.')}
            </Text>
            <ActionButton label={t('Bật thông báo', 'Enable notifications')} onPress={() => { void enableReminders(); }} />
          </>}
          {(reminderStatus === 'unavailable' || reminderStatus === 'limited') && (
            <Text style={[styles.detail, { color: colors.error }]}>
              {t('Dữ liệu đã khôi phục. Mở lại app để thử đồng bộ lời nhắc.', 'Your data was restored. Reopen the app to retry syncing reminders.')}
            </Text>
          )}
        </View>
      )}
      {preview && (
        <CalendarDialog title={t('Xác nhận khôi phục', 'Confirm restore')}
          subtitle={t(`Bản sao lưu ngày ${formatDate(todayInVietnam(new Date(preview.backup.createdAt)))}`,
            `Backup from ${formatDate(todayInVietnam(new Date(preview.backup.createdAt)))}`)}
          closeLabel={t('Đóng khôi phục', 'Close restore')} busy={busy} onClose={closePreview}>
          {preview.duplicates > 0 && (
            <View style={styles.summary}>
              <Text style={[styles.detail, styles.choiceLabel, { color: colors.text }]}>{conflicts}</Text>
              <View role="radiogroup" accessibilityLabel={conflicts} style={styles.summary}>
                {([
                  { value: 'keep-local', label: t('Giữ bản trên máy này', 'Keep copies on this device') },
                  { value: 'prefer-recent', label: t('Ưu tiên bản sửa gần nhất', 'Prefer the most recently edited copy') },
                ] as const).map(({ value, label }) => (
                  <Pressable key={value} role="radio" accessibilityLabel={label} aria-checked={policy === value}
                    disabled={busy} onPress={() => setPolicy(value)} style={[styles.choice, {
                      borderColor: policy === value ? colors.accent : colors.border,
                      backgroundColor: policy === value ? colors.soft : colors.field,
                    }]}>
                    <Text style={[styles.detail, styles.choiceLabel, { color: policy === value ? colors.accent : colors.text }]}>
                      {policy === value ? '✓ ' : ''}{label}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {policy === 'prefer-recent' && (
                <Text style={[styles.detail, { color: colors.muted }]}>
                  {t('Nếu giờ sửa bằng nhau hoặc tệp thiếu giờ sửa, giữ bản trên máy. Bản có giờ sửa được ưu tiên hơn bản chưa ghi nhận giờ sửa.',
                    'If edit times tie or the file has no edit time, keep the local copy. A recorded edit time takes precedence over an unknown one.')}
                </Text>
              )}
            </View>
          )}
          <View style={[styles.summary, styles.preview, { backgroundColor: colors.soft }]} accessibilityLiveRegion="polite">
            <Text style={[styles.detail, { color: colors.text }]}>
              {t(`${preview.added} sự kiện sẽ được thêm · ${updates} sẽ cập nhật · ${preview.duplicates - updates} sự kiện trùng giữ bản trên máy.`,
                `${preview.added} events will be added · ${updates} will be updated · ${preview.duplicates - updates} matches will keep the local copy.`)}
            </Text>
            <Text style={[styles.detail, { color: colors.text }]}>
              {t('Tệp sẽ thay cài đặt giao diện, ngôn ngữ, màu đã lưu, cấu hình widget và ảnh nền trên máy này.',
                'The file will replace appearance, language, saved colors, widget settings and background photos on this device.')}
            </Text>
          </View>
          {errorMessage}
          <View style={[styles.actions, styles.confirm]}>
            <ActionButton label={t('Hủy', 'Cancel')} disabled={busy} onPress={closePreview} />
            <ActionButton primary label={busy ? t('Đang khôi phục…', 'Restoring…') : t('Khôi phục', 'Restore')}
              disabled={busy} onPress={confirmRestore} />
          </View>
        </CalendarDialog>
      )}
    </Surface>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 10 },
  title: { fontSize: 20, fontWeight: '800' },
  detail: { fontSize: 13, lineHeight: 19 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  confirm: { justifyContent: 'flex-end' },
  summary: { gap: 6 },
  preview: { padding: 12, borderRadius: 8 },
  choice: { borderRadius: radius.control, borderWidth: 1, minHeight: 44, justifyContent: 'center', padding: 9 },
  choiceLabel: { fontWeight: '700' },
});
