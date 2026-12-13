import { StyleSheet, Text, type TextProps } from 'react-native';

// Hook que devuelve el color correcto según el tema actual (claro u oscuro)
import { useThemeColor } from '@/hooks/use-theme-color';

// Props del componente: hereda todas las props normales de <Text>,
// más colores opcionales para cada tema y un "type" que define el estilo visual.
export type ThemedTextProps = TextProps & {
  lightColor?: string; // color a usar en tema claro (opcional, sobreescribe el color por defecto)
  darkColor?: string; // color a usar en tema oscuro (opcional, sobreescribe el color por defecto)
  type?: 'default' | 'title' | 'defaultSemiBold' | 'subtitle' | 'link';
};

// Componente de texto reutilizable que se adapta automáticamente al tema (claro/oscuro)
// y permite elegir entre varios estilos predefinidos mediante la prop "type".
export function ThemedText({
  style,
  lightColor,
  darkColor,
  type = 'default', // por defecto usa el estilo "default" si no se especifica otro
  ...rest
}: ThemedTextProps) {
  // Calcula el color de texto según el tema activo y los colores pasados por props
  const color = useThemeColor({ light: lightColor, dark: darkColor }, 'text');

  return (
    <Text
      style={[
        { color },
        // Solo se aplica el estilo que coincide con el "type" recibido; el resto queda undefined
        type === 'default' ? styles.default : undefined,
        type === 'title' ? styles.title : undefined,
        type === 'defaultSemiBold' ? styles.defaultSemiBold : undefined,
        type === 'subtitle' ? styles.subtitle : undefined,
        type === 'link' ? styles.link : undefined,
        style, // permite sobreescribir estilos desde el componente padre
      ]}
      {...rest}
    />
  );
}

// Estilos predefinidos para cada variante de texto ("type")
const styles = StyleSheet.create({
  default: {
    fontSize: 16,
    lineHeight: 24,
  },
  defaultSemiBold: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '600',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    lineHeight: 32,
  },
  subtitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  link: {
    lineHeight: 30,
    fontSize: 16,
    color: '#0a7ea4', // color celeste usado para enlaces
  },
});
