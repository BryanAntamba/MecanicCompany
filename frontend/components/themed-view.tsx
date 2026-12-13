import { View, type ViewProps } from 'react-native';

// Hook que devuelve el color correcto según el tema actual (claro u oscuro)
import { useThemeColor } from '@/hooks/use-theme-color';

// Props del componente: hereda todas las props normales de <View>,
// más colores de fondo opcionales para cada tema.
export type ThemedViewProps = ViewProps & {
  lightColor?: string; // color de fondo a usar en tema claro
  darkColor?: string; // color de fondo a usar en tema oscuro
};

// Contenedor (<View>) reutilizable que ajusta automáticamente su color de fondo
// según el tema activo (claro/oscuro) de la app.
export function ThemedView({ style, lightColor, darkColor, ...otherProps }: ThemedViewProps) {
  // Calcula el color de fondo según el tema activo y los colores pasados por props
  const backgroundColor = useThemeColor({ light: lightColor, dark: darkColor }, 'background');

  return <View style={[{ backgroundColor }, style]} {...otherProps} />;
}
