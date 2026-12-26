import { MealFlowScreen } from './scan';

/** Voice mode: say what you ate. It is a screen of its own, separate from the camera scanner, and shares the same review and save steps. */
export default function VoiceScreen() {
  return <MealFlowScreen initial='voice' />;
}
