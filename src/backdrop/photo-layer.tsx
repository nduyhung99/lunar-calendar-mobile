import { LinearGradient } from 'expo-linear-gradient';
import { Image, StyleSheet, View } from 'react-native';
import { backdropLayerOpacity } from './scopes';

export function BackdropPhoto({ uri, overlay }: { uri: string; overlay?: readonly [string, string] }) {
  return (
    <View aria-hidden pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Image source={{ uri }} resizeMode="cover" style={styles.image} />
      {overlay && <LinearGradient colors={overlay} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFill, { opacity: backdropLayerOpacity }]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  image: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
});
