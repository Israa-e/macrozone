import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import { useScanLang } from './ScanLang';
import Button from '@/components/Button';
import Card from '@/components/Card';
import Field from '@/components/Field';
import ProgressBar from '@/components/ProgressBar';
import { Answer, Question } from '@/nutrition/questions';
import { colors, radius, spacing, typography } from '@/styles/global';
import { parseNumber } from '@/utils/macros';

type Props = {
  question: Question;
  index: number;
  total: number;
  itemName?: string;
  onAnswer: (a: Answer) => void;
  onSkip: () => void;
};

export default function QuestionCard({ question, index, total, itemName, onAnswer, onSkip }: Props) {
  const { t, text } = useScanLang();
  const [custom, setCustom] = useState('');
  const n = parseNumber(custom);
  const customValid = custom.trim() !== '' && Number.isFinite(n) && n >= 0;

  const prompt = t(`q.${question.topic}` as 'q.portion', { item: itemName ?? t('q.item.fallback') });

  return (
    <Card style={styles.card}>
      <ProgressBar value={index + 1} goal={total} color={colors.lavender} trackColor={colors.lavenderSoft} height={8} />
      <Text style={[typography.label, text, { color: colors.lavenderText }]}>{t('q.progress', { n: index + 1, total })}</Text>
      <Text style={[typography.title, styles.prompt, text]} accessibilityRole='header'>
        {prompt}
      </Text>

      <View style={styles.options}>
        {question.optionIds.map((id) => (
          <Pressable
            key={id}
            accessibilityRole='button'
            onPress={() => onAnswer({ optionId: id })}
            style={({ pressed }) => [styles.option, pressed && { backgroundColor: colors.primarySoft, borderColor: colors.primaryBright }]}
          >
            <Text style={[typography.body, styles.optionText, text]}>{t(`q.${question.topic}.${id}` as 'q.portion.small')}</Text>
          </Pressable>
        ))}
      </View>

      {question.custom && (
        <View style={styles.custom}>
          <Field
            label={question.custom === 'grams' ? t('q.customGrams') : t('q.customPercent')}
            keyboardType='decimal-pad'
            suffix={question.custom === 'grams' ? 'g' : '%'}
            value={custom}
            onChangeText={setCustom}
          />
          <Button title={t('q.apply')} variant='secondary' disabled={!customValid} onPress={() => onAnswer({ custom: n })} />
        </View>
      )}

      <Pressable onPress={onSkip} accessibilityRole='button' style={styles.skip}>
        <Text style={styles.skipText}>{t('q.skip')}</Text>
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  prompt: { fontSize: 22, letterSpacing: 0 },
  options: { gap: spacing.sm },
  option: {
    minHeight: 54,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  optionText: { fontWeight: '600' },
  custom: { gap: spacing.sm },
  skip: { alignSelf: 'center', paddingVertical: spacing.sm },
  skipText: { color: colors.textSecondary, fontWeight: '600', fontSize: 14 },
});
