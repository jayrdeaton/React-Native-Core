# @rific/core

Shared utilities for `@rific` packages and the apps that use them. Several `@rific` packages are built on
it, and an app can use every piece directly.

**[Live demo](https://rific.jaydeaton.com/demos/core)**

- `createSettingsContext`: a generic Context/Provider/hook factory for a live, patchable settings
  object whose persistence the consuming app owns.
- `createSettingsSlice`: the same idea for Redux: a generic reducer + action-creator factory, with
  zero dependency on `@reduxjs/toolkit` (or any Redux library at all).
- `createModuleConfig`: a generic module-level config singleton, for injecting an optional peer
  module (`react-native-paper`, `expo-camera`, etc.) without a hard dependency on it.
- `safeBack`: a zero-argument expo-router back-navigation guard (falls back to a configured path
  instead of throwing when there's no back-stack to pop), built on `createModuleConfig` so this
  package still doesn't hard-depend on `expo-router`.
- Keep Awake (`KeepAwakeProvider`, `useKeepAwake`, `useKeepAwakeSettings`, `keepAwakeReducer`): an
  opt-in, persisted "keep the screen on" setting plus the hook that honors it, with `expo-keep-awake`
  injected by the app so this package never imports it.
- `useIsTouchPrimaryDevice`: whether this is a touch device (a phone or tablet, in its browser too) or a
  computer. `setTouchPrimaryDevice` lets a package with native code correct it for an iOS app on a Mac.
- `useSettledWindowDimensions` and `useSettledLayout`: window and container sizes that hold up on the web,
  where the first reading can be wrong or never come.
- `useBackButton`: Android's back button or gesture, handled while a component is up.
- Small helpers: `clamp`, `commaString`, `isRecord` and `errorMiddleware`.

## Why this exists

`feedback-press` (sound + haptics), `scroll-view`, and `auto-paper`'s `ThemeProvider` each hand-roll
the same ~30-line shape independently: a Context holding `{settings, set}`, a Provider taking
`initialValue`/`onChange` so the app decides where (or whether) the setting is persisted, and an
inert no-Provider-mounted default so nothing crashes if it's used without one. Each of those same
three packages *also* independently hand-rolls an equivalent Redux slice - the exact same
`createAction`/`.match()`/if-chain reducer, copy-pasted verbatim across all four files that need it
(`hapticSlice.ts`, `soundSlice.ts`, `scrollViewSlice.ts`, `themeSlice.ts`). And `drawer`, `scanner`,
and `resizable-input` each hand-roll the same module-level `let config` / `configureX` / `getXConfig`
/ `XProvider` singleton for one-time optional-peer injection. `createSettingsContext`,
`createSettingsSlice`, and `createModuleConfig` are each one of those shapes, written once.

## `createSettingsContext` - Context-based settings

```ts
import { createSettingsContext } from '@rific/core'

export type OrientationLockSettings = { locked: boolean }

export const { Provider: OrientationLockProvider, useSettings: useOrientationLockSettings } =
  createSettingsContext<OrientationLockSettings>({ locked: false })
```

```tsx
// App root
<OrientationLockProvider
  initialValue={{ locked: persistedLockOrientation }}
  onChange={(settings) => dispatch(gameActions.setLockOrientation(settings.locked))}
>
  <App />
</OrientationLockProvider>
```

`initialValue` seeds the Provider at mount and stays live afterwards. When a key's value in a new
`initialValue` differs from the previous one, the Provider adopts it, so passing Redux state in and
dispatching a settings action elsewhere (for example from a settings screen) updates every
`useSettings()` consumer. Keys whose value did not change are left alone, so a local `set()` is never
overwritten by an unrelated re-render, `undefined` values are ignored, and a new object with the
same values is a no-op. A value that only echoes what the Provider last reported through `onChange`
is ignored too, so the usual round trip (`onChange` dispatches to Redux, Redux feeds `initialValue`)
cannot loop or undo a newer change. `onChange` fires for adopted changes as well as `set()` calls.

For the common case of a caller that only needs one field of the settings object as a plain
`{value, setValue}` pair (mirrors `useOrientationLock`/`useSoundSettings`/`useHapticSettings`'s own
shape), wrap the generated `useSettings` with `createSettingHook`:

```ts
import { createSettingHook } from '@rific/core'

export const useOrientationLock = createSettingHook(useOrientationLockSettings, 'locked')
// const { value: locked, setValue: setLocked } = useOrientationLock()
```

A settings object with several fields a caller patches together at once (e.g. sound + haptics) is
better served calling the generated `useSettings()` directly and patching as needed, rather than one
`createSettingHook` per field.

## `createSettingsSlice` - Redux-based settings

Same settings shape, for apps that persist through Redux instead of (or alongside) a Context. No
dependency on `@reduxjs/toolkit`: works with RTK stores, vanilla Redux, or any reducer-based state
container.

```ts
import { createSettingsSlice } from '@rific/core'

export type HapticSettings = { vibrate: boolean }

export const { actions: hapticActions, reducer: hapticReducer } = createSettingsSlice('haptic', {
  initialState: { vibrate: true } as HapticSettings
})
// hapticActions.initialize({ vibrate: false }), hapticActions.setVibrate(false)
```

By default every field of `initialState` gets its own `setX` action (`setVibrate`, `setEnabled`,
...) and `initialize` replaces the whole state wholesale - matching the fleet's most common shape.
Three optional knobs cover the rest:

```ts
export const { actions: themeActions, reducer: themeReducer, createReducer: createThemeReducer, selectors } = createSettingsSlice('theme', {
  initialState: { appearance: 'system', blur: true, color: '#6750a4', harmony: 'split-complementary' } as ThemeState,
  initializeMode: 'merge',        // initialize(patch) merges instead of replacing
  selectors: ['appearance', 'color'] // adds selectAppearance(state)/selectColor(state)
})

// createReducer lets a consumer override the default initial state at construction time -
// independent of the runtime `initialize` action:
const reducer = createThemeReducer({ color: DEFAULT_APP_COLOR })
```

To expose zero per-field setters (only `initialize`), pass `fieldSetters: []` - useful for a
settings object an app only ever replaces wholesale, never patches one field at a time.

## `createModuleConfig` - optional peer-module injection

```ts
import { createModuleConfig } from '@rific/core'
import type { OptionalModule } from '@rific/core'

export type MyPackageConfig = {
  paper?: OptionalModule<PaperModuleShape>
}

export const { configure: configureMyPackage, getConfig: getMyPackageConfig, Provider: MyPackageProvider } =
  createModuleConfig<MyPackageConfig>()
```

```tsx
// App root - either call configure directly, or mount the generated Provider:
<MyPackageProvider paper={RNPaper}>
  <App />
</MyPackageProvider>
```

Plain module-level state, not React Context - this is one-time app setup ("does this app have
`react-native-paper`?"), not per-render reactive state, so calling `configure` again after
components have already rendered won't retroactively update them. Fine for startup config, not for
runtime toggling.

## `safeBack` - expo-router back-navigation guard

Same injection pattern as `createModuleConfig` above, applied to one concrete case: guarding
`router.back()` against expo-router's "GO_BACK was not handled by any navigator" error toast when a
screen has no back-stack to pop (a deep link, a refresh, a tab's very first navigation).

```ts
// src/utils/navigation.ts - once, at module load
import { router } from 'expo-router'
import { configureNavigation, safeBack } from '@rific/core'

configureNavigation({ router })

export { safeBack }
```

```tsx
import { safeBack } from '@/utils/navigation'

<Button onPress={safeBack}>Back</Button>
// or call it directly: safeBack()
```

`safeBack()` is zero-argument on purpose, so it keeps working as a bare callback reference
(`onBack={safeBack}`) everywhere it's used. It reads the router back out via `getNavigationConfig()`
instead of taking one as a parameter: no router configured is a no-op; otherwise it calls
`router.back()` when `router.canGoBack()`, else `router.replace(fallbackPath)` (default `'/'`,
overridable via `configureNavigation({ fallbackPath })`). `configureNavigation`/`getNavigationConfig`
are just that one `createModuleConfig<SafeBackConfig>` instance's own `configure`/`getConfig`, so
`expo-router` itself is never imported by this package - `SafeBackRouter` mirrors only the 3 methods
`safeBack` actually calls (`canGoBack`/`back`/`replace`).

## Keep Awake - opt-in "keep the screen on" setting

Stops the screen from dimming and auto-locking on a screen where nobody touches it for a while (a
game steered by tilt, a long think between turns, a map that's recording). Built from the pieces
above: a `createSettingsContext` setting (`{ enabled: boolean }`, default `true`), a
`createSettingsSlice` slice to persist it, and one hook. Nothing happens until the app mounts the
Provider with `expo-keep-awake` passed in, so apps that don't opt in are unaffected.

```tsx
// App root, once. Same bridge shape as feedback-press's sound/haptics.
import { keepAwakeActions, KeepAwakeProvider, type KeepAwakeSettings } from '@rific/core'
import * as ExpoKeepAwake from 'expo-keep-awake'

const KeepAwakeBridge = ({ children }: Props) => {
  const keepAwake = useSelector((state: RootState) => state.keepAwake)
  const dispatch = useDispatch()
  const onChange = useCallback((settings: KeepAwakeSettings) => dispatch(keepAwakeActions.initialize(settings)), [dispatch])
  return (
    <KeepAwakeProvider expoKeepAwake={ExpoKeepAwake} initialValue={keepAwake} onChange={onChange}>
      {children}
    </KeepAwakeProvider>
  )
}
```

```ts
// store.ts: mount the slice under `keepAwake` (its namespace, which its REHYDRATE handling expects)
import { keepAwakeReducer } from '@rific/core'

const rootReducer = combineReducers({ /* ... */ keepAwake: keepAwakeReducer })
```

```tsx
// The screen that needs it (a game's /game), not app-wide:
import { useKeepAwake } from '@rific/core'

useKeepAwake('game')
// Only some of the time? A hook can't be conditional, so pass `active`:
useKeepAwake('map', { active: recording })
```

- `useKeepAwake(tag?, { active? })` keeps the screen awake while the calling component is mounted,
  the setting is on, `active` is true (the default), and a module was injected. `tag` defaults to one
  unique to that hook instance, so two callers never release each other's lock. Failed
  `expo-keep-awake` calls are swallowed: on web, activation is refused where the wake-lock
  Permissions-Policy is missing (a browser iframe), and deactivation rejects when no lock is held.
  On web it asks for the lock again each time the page is visible again, since a browser releases
  it whenever the page is hidden (another tab, another app, the screen off). Its calls run one at a
  time, so leaving the screen before the lock arrives still releases it.
- `useKeepAwakeSettings()` is the `{ settings, set }` pair for a settings screen's toggle.
  `KeepAwakeSettingsContext` is the React context it reads (`createSettingsContext`'s `Context`).
- `useExpoKeepAwake()` returns the injected module, or `undefined` when there isn't one or the
  platform can't keep the screen awake: a browser without the Screen Wake Lock API (older
  browsers, and iPhone home-screen web apps before iOS 18.4). A settings screen should hide its
  toggle in that case, since it would do nothing. `@tastic/hud`'s settings dialog does exactly this.
- `keepAwakeActions.initialize(settings)` / `keepAwakeActions.setEnabled(value)` and
  `keepAwakeReducer` are the slice; `defaultKeepAwakeSettings` is `{ enabled: true }`.

Unlike `createModuleConfig`, the module is held in React Context (like `@rific/auto-paper`'s
`expoBlur`), because a settings UI reads it to decide whether to show the toggle at all.

## `useIsTouchPrimaryDevice` - touch, or a computer

```tsx
import { useIsTouchPrimaryDevice } from '@rific/core'

const isTouch = useIsTouchPrimaryDevice()
```

- **On the web,** `true` for a phone's or tablet's browser: a touch screen without a mouse or trackpad as its
  primary pointer. Any other browser is a computer, however thin its window. It follows a mouse or trackpad
  being attached or taken away.
- **On native,** `true`, except in an iOS app running on a Mac, and only once something has said so. This package
  has no native code and can't tell a Mac from an iPad, so a package that can calls
  `setTouchPrimaryDevice(false)`, and every component reading the hook follows it.
- It's a best guess at "no keyboard here", which no web API reports. Keep both ways in working and use it to
  decide which to show first.

```ts
import { setTouchPrimaryDevice } from '@rific/core'

if (MyNativeModule.isMac) setTouchPrimaryDevice(false)
```

`setTouchPrimaryDevice(isTouchPrimary)` does nothing on the web, which finds out for itself.

## `useSettledWindowDimensions`, `useSettledLayout` - sizes that settle on the web

Through Expo Router's web output, react-native-web's `useWindowDimensions()` can report a wrong or zero size at
first, and a container's `onLayout` can never fire on the first mount, so whatever is sized from them stays blank
until something forces a real browser resize. Both hooks correct the first reading. Native has no such race, so
there they're the plain versions.

```tsx
import { useSettledLayout, useSettledWindowDimensions } from '@rific/core'

const { width, height } = useSettledWindowDimensions()

const { ref, onLayout, size } = useSettledLayout()
return (
  <View ref={ref} onLayout={onLayout} style={{ flex: 1 }}>
    {size && <Board width={size.width} height={size.height} />}
  </View>
)
```

- **`useSettledWindowDimensions()`** returns `{ width, height, fontScale, scale }`. On native it is
  `useWindowDimensions` itself. On the web it reads `window.innerWidth` and `innerHeight` directly, follows every
  `resize` event, and reads again two animation frames after mount. It reports `fontScale` 1 and `scale` as
  `window.devicePixelRatio`.
- **`useSettledLayout(options?)`** returns `{ ref, onLayout, size }`: put `ref` and `onLayout` on the container, and
  `size` is `{ width, height }` once measured, `null` before. A layout with no width or no height is ignored, so
  the last size stands while a screen is hidden. On the web, if no size has come two animation frames after mount,
  it measures the element's own layout size (`offsetWidth` and `offsetHeight`), which a turned or scaled parent
  doesn't change. The ref's type is `View`'s by default: `useSettledLayout<T>()` for another.
- **A `resize` event goes with it.** On the web both also send the window a synthetic `resize` event at that
  two-frame mark (`useSettledLayout` only when it had no size yet), because a `@shopify/react-native-skia` web
  `<Canvas>` can have the right size and still never paint its first frame without one. For a view that holds no
  canvas, turn it off with `useSettledLayout({ resizeEvent: false })`.

Types: `SettledLayoutSize`, `UseSettledLayoutOptions`, `UseSettledLayoutResult`.

## `useBackButton` - Android's back button

```tsx
import { useBackButton } from '@rific/core'

// Back closes this dialog, and nothing behind it hears the press
useBackButton(onDismiss, { active: visible })

// Only sometimes: false leaves this press to whatever is behind
useBackButton(() => {
  if (!searching) return false
  closeSearch()
})
```

- It listens while the component is mounted and `active` (default `true`). The last one to start listening is asked
  first, so a dialog hears back before the screen under it.
- Returning `false` passes the press on. Returning anything else, or nothing, means it's been handled. This differs
  from React Native's own `BackHandler`, where returning nothing passes it on.
- The handler can be a new function every render: the latest is always the one called, and its place in the order
  doesn't change.
- A screen stays mounted under the one pushed over it. To listen only while it's in front, pass
  `active: useIsFocused()` (from `expo-router`).
- It does nothing on iOS, or on the web, where back is the browser's.

Types: `BackButtonHandler`, `UseBackButtonOptions`.

## Helpers

| Export | Description |
|--------|-------------|
| `clamp(value, min, max)` | `value`, held between `min` and `max`. Runs in a worklet too. When `min` is over `max`, `max` wins. |
| `commaString(value)` | A number with a comma at each thousand: `1234567.891` gives `'1,234,567.891'`. The same in every locale. |
| `isRecord(value)` | Whether a value is an object whose fields can be read (`value is Record<string, unknown>`): not null, and not an array. For checking what comes back from storage or a server. |
| `errorMiddleware` | Redux middleware that keeps any action carrying an `error` from the reducers. `dispatch` still returns the action. |

```ts
import { errorMiddleware } from '@rific/core'

const store = configureStore({
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(errorMiddleware),
  reducer
})
```

Redux Toolkit's rejected thunks carry an `error`, so with `errorMiddleware` in place no reducer sees them: a slice's
`rejected` case never runs.

## `useWorkletCallback` - calling a component from a worklet without leaking it

`runOnJS(fn)` / `scheduleOnRN(fn)` inside a worklet the component keeps (a Gesture in `useMemo`, a `useAnimatedReaction`, a scroll handler) makes react-native-worklets hold `fn` natively, and Hermes treats that as a GC root. When `fn` is one of the component's own callbacks, the component can never be collected. Register the callback and call only the module-level `callWorkletCallback` from the worklet:

```tsx
const key = useWorkletCallback(onClose)
const tap = Gesture.Tap().onEnd(() => {
  runOnJS(callWorkletCallback)(key)
})
```

The latest callback is always called, a key is ignored after unmount, and arguments are whatever a worklet can send. One-shot `withTiming` completions the component does not keep do not need it.

## `OptionalModule<T>`

Names the convention several packages already follow for the `paper`/`camera`/`autoPaper`-style
props above: mirror only the small slice of the injected module's shape you actually use as a local
type (never `typeof import('the-real-package')`, which still forces the type-checker to resolve the
real module), accept it as an explicit prop rather than auto-detecting it (Metro doesn't rewrite a
`require()`-in-`try/catch` call into its module graph inside an ESM build, so auto-detection breaks
silently), and degrade gracefully when it's omitted. `OptionalModule<T>` is just `T | undefined` -
its only value is giving that convention one name to point back to instead of re-deriving the
reasoning fresh in every package's own doc comment.

## Install

```bash
npm install @rific/core
```

## Peer Dependencies

- `react` (>=19.0.0)
- `react-native` (>=0.76.0): only `useSettledWindowDimensions` and `useBackButton` import it.
- `expo-router` (>=57.0.0): optional (`peerDependenciesMeta.optional`). Only needed if you use
  `safeBack`, and even then this package never imports `expo-router` itself - you inject your own
  `router` via `configureNavigation({ router })`.
- `expo-keep-awake` (>=12.0.0): optional. Only needed for Keep Awake, and only as the module you pass
  to `KeepAwakeProvider`'s `expoKeepAwake` prop; this package never imports it. 12.0.0 is the first
  version with `activateKeepAwakeAsync`.

---

Made by [Infinite Token](https://www.infinitetoken.com), the team behind [Lumber](https://lumber.infinitetoken.com): end-to-end encrypted logging.
