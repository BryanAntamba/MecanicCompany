// Re-exporta directamente el hook "useColorScheme" nativo de React Native.
// Este hook detecta si el dispositivo está en modo claro ("light") u oscuro ("dark"),
// y se usa como base para que componentes como ThemedText/ThemedView elijan sus colores.
export { useColorScheme } from 'react-native';
