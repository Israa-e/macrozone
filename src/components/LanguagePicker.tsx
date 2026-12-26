import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Choice from '@/components/health/Choice';
import { useScanLang } from '@/components/scan/ScanLang';
import Text from '@/components/Text';
import { fontFamilyFor } from '@/styles/fonts';
import { LANGUAGES } from '@/i18n/languages';
import { colors, radius, spacing } from '@/styles/global';

const fold = (s: string) => s.toLocaleLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/**
 * Every supported language by its own name (never translated), with a search box. Picking one switches the whole app at once;
 * nothing else is reset. Shown in a sheet opened from the Settings language row, the only place the language is changed.
 */
export function LanguageList({ searchable = true, onPick }: { searchable?: boolean; onPick?: () => void }) {
  const { lang, setLang, ta, rtl, row } = useScanLang();
  const [query, setQuery] = useState('');
  const shown = useMemo(() => {
    const q = fold(query.trim());
    if (!q) return LANGUAGES;
    return LANGUAGES.filter((l) => fold(l.nativeName).includes(q) || fold(l.englishName).includes(q) || l.code === q);
  }, [query]);

  return (
    <View style={styles.wrap}>
      {searchable && (
        <View style={[styles.search, row]}>
          <Ionicons name='search' size={18} color={colors.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={ta('lang.search')}
            placeholderTextColor={colors.textSecondary}
            accessibilityLabel={ta('lang.search')}
            autoCorrect={false}
            autoCapitalize='none'
            style={[styles.input, { textAlign: rtl ? 'right' : 'left', fontFamily: fontFamilyFor(rtl, 400) }]}
          />
        </View>
      )}
      {shown.length === 0 ? (
        <Text style={[styles.empty, { textAlign: rtl ? 'right' : 'left' }]}>{ta('lang.noMatch')}</Text>
      ) : (
        <Choice options={shown.map((l) => ({ value: l.code, label: l.nativeName }))} value={lang} onChange={(l) => { setLang(l); onPick?.(); }} layout='stack' label={ta('set.language')} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  search: { alignItems: 'center', gap: spacing.sm, minHeight: 48, paddingHorizontal: spacing.lg, borderRadius: radius.pill, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.surface },
  input: { flex: 1, minWidth: 0, fontSize: 15, lineHeight: 21, color: colors.text, paddingVertical: spacing.sm },
  empty: { fontSize: 14, lineHeight: 20, color: colors.textSecondary, paddingVertical: spacing.md },
});
