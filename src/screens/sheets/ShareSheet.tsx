import * as Sharing from 'expo-sharing';
import { useRef, useState } from 'react';
import { Platform, Share, StyleSheet, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { BottomSheet } from '../../components/BottomSheet';
import { Button } from '../../components/Button';
import { ShareCard, type ShareCardData } from '../../components/ShareCard';
import { useCalculator } from '../../state/CalculatorContext';
import { useTheme } from '../../theme';
import { buildShareText } from '../../utils/shareSummary';

// ⬇️ MANUAL KNOB: slide the whole "Share the split" sheet down. Bigger = lower.
// Safe up to ~32; beyond that the buttons start reaching the home indicator.
const SHEET_DROP = 28;

export function ShareSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { state, results, format } = useCalculator();
  const { spacing, typography, colors, radii } = useTheme();
  const cardRef = useRef<View>(null);
  const [busy, setBusy] = useState(false);

  const data: ShareCardData = {
    placeName: state.placeName.trim() || null,
    dateLabel: new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
    totalCents: results.totalCents,
    tipCents: results.tipCents,
    lines: results.perPerson.map((p) => ({ name: p.displayName, owesCents: p.owesCents })),
  };

  const shareText = async () => {
    const message = buildShareText({
      placeName: data.placeName ?? undefined,
      totalCents: data.totalCents,
      tipCents: data.tipCents,
      lines: data.lines,
      format,
    });
    try {
      await Share.share({ message });
    } catch {
      // user dismissed or platform unsupported — nothing to clean up
    }
  };

  const shareImage = async () => {
    if (Platform.OS === 'web' || !cardRef.current) return;
    setBusy(true);
    try {
      const uri = await captureRef(cardRef, { format: 'png', quality: 1 });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Share split' });
      }
    } catch {
      // capture/share cancelled
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} dropBy={SHEET_DROP}>
      <View style={{ gap: spacing.lg }}>
        <Text style={[typography.heading, { color: colors.textPrimary }]}>Share the split</Text>
        <View style={styles.preview}>
          {/* Soft shadow on the wrapper (not the captured card) so the white
              card's edges read against the white sheet in light mode. */}
          <View style={[styles.cardShadow, { borderRadius: radii.lg }]}>
            <ShareCard ref={cardRef} data={data} format={format} />
          </View>
        </View>
        <Button
          title={busy ? 'Preparing…' : 'Share as image'}
          onPress={shareImage}
          disabled={busy || Platform.OS === 'web'}
        />
        <View style={{ marginTop: -10 }}>
          <Button title="Share as text" variant="secondary" onPress={shareText} />
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  preview: {
    alignItems: 'center',
  },
  cardShadow: {
    backgroundColor: '#FFFFFF',
    borderCurve: 'continuous',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 8,
  },
});
