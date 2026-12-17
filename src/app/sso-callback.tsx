import { Redirect } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';

// On web, Google / Apple sign-in runs in a popup that comes back to this address. Telling the browser module we are
// done passes the result to the window that started the sign-in and closes the popup. On phones this address is
// intercepted before it reaches the router (see +native-intent), so only web gets here.
WebBrowser.maybeCompleteAuthSession();

export default function SsoCallback() {
  // If it was opened as a normal page instead of a popup, just go to the app: it routes by sign-in state.
  return <Redirect href='/' />;
}
