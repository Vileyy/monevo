import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import MascotFaceImage from '../../../../assets/mascots/mascot-face.webp';

export interface MascotFaceProps {
  size?: number;
}

export function MascotFace({ size = 88 }: MascotFaceProps) {
  return (
    <View style={{ width: size, height: size }} pointerEvents="none">
      <Image
        source={MascotFaceImage}
        style={styles.image}
        contentFit="contain"
        accessibilityIgnoresInvertColors
      />
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    width: '100%',
    height: '100%',
  },
});
