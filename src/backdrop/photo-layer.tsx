import { Image, StyleSheet, View } from 'react-native';
import { contrastRatio } from '../ui/theme-colors';

export function BackdropPhoto({ uri, ink }: { uri: string; ink: string }) {
  const darkInk = contrastRatio(ink, '#FFFFFF') >= contrastRatio(ink, '#000000');
  return (
    <View aria-hidden pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Image source={{ uri }} resizeMode="cover" style={styles.image} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: darkInk ? '#FFFFFF88' : '#00000088' }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  image: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
});
