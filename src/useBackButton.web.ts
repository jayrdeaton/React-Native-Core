import type { BackButtonHandler, UseBackButtonOptions } from './useBackButton'

// Nothing to listen to: a browser's back is the router's, and react-native-web's BackHandler only logs an error.
export function useBackButton(_onBack: BackButtonHandler, _options?: UseBackButtonOptions): void {}
