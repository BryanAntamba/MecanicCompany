// SymbolView permite usar los íconos nativos de Apple (SF Symbols) solo en iOS.
import { SymbolView, SymbolViewProps, SymbolWeight } from 'expo-symbols';
import { StyleProp, ViewStyle } from 'react-native';

// Versión específica para iOS del componente IconSymbol.
// Gracias al sufijo ".ios.tsx", React Native/Expo elige este archivo automáticamente
// cuando la app corre en iOS (en Android u otras plataformas se usa otra implementación).
export function IconSymbol({
  name,
  size = 24, // tamaño por defecto del ícono (ancho y alto en píxeles)
  color,
  style,
  weight = 'regular', // grosor del trazo del símbolo, por defecto "regular"
}: {
  name: SymbolViewProps['name']; // nombre del SF Symbol a mostrar (ej: "house.fill")
  size?: number;
  color: string;
  style?: StyleProp<ViewStyle>;
  weight?: SymbolWeight;
}) {
  return (
    <SymbolView
      weight={weight}
      tintColor={color} // color con el que se pinta el símbolo
      resizeMode="scaleAspectFit" // escala el símbolo manteniendo su proporción
      name={name}
      style={[
        {
          width: size,
          height: size,
        },
        style, // permite sobreescribir o agregar estilos extra desde fuera
      ]}
    />
  );
}
