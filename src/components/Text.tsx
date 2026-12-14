import { StyleSheet, Text as RNText, type TextProps } from 'react-native';
import { useScanLang } from '@/components/scan/ScanLang';
import { fontFamilyFor } from '@/styles/fonts';

/** Drop-in replacement for react-native's Text that applies the brand font (Nunito / Cairo) for the weight in its style. */
export default function Text({ style, ...rest }: TextProps) {
  const { rtl } = useScanLang();
  const flat = StyleSheet.flatten(style) ?? {};
  const { fontWeight, fontFamily, ...others } = flat;
  return <RNText {...rest} style={[others, { fontFamily: fontFamily ?? fontFamilyFor(rtl, fontWeight) }]} />;
}
