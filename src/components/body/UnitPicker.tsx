import Choice from '@/components/health/Choice';
import { useScanLang } from '@/components/scan/ScanLang';
import { useUnits } from '@/hooks/useUnits';

/** cm / in switch. Measurements are always stored in cm, the choice only changes what is typed and shown. */
export function LengthUnitPicker() {
  const { tb } = useScanLang();
  const { length, setLength } = useUnits();
  return <Choice options={[{ value: 'cm', label: tb('unit.cm') }, { value: 'in', label: tb('unit.in') }]} value={length} onChange={setLength} label={tb('unit.length')} />;
}

/** kg / lb switch for entering and reading body weight. Weight is always stored in kg. */
export function WeightUnitPicker() {
  const { tb } = useScanLang();
  const { weight, setWeight } = useUnits();
  return <Choice options={[{ value: 'kg', label: tb('unit.kg') }, { value: 'lb', label: tb('unit.lb') }]} value={weight} onChange={setWeight} label={tb('unit.length')} />;
}
