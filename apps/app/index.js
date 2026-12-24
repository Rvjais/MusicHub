// The background handlers must be registered before the app itself loads: Android
// starts only this file when a call arrives while MehfilAdda is closed.
import './src/lib/push/background';
import 'expo-router/entry';
