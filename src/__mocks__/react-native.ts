// What this package imports from react-native at runtime. Its own source is Flow, which Jest can't load here.
export const useWindowDimensions = jest.fn(() => ({ width: 402, height: 874, scale: 3, fontScale: 1 }))

type Handler = () => boolean | null | undefined
const handlers: Handler[] = []

// As the real one: the last to listen is asked first, until one returns true. `press` says whether any did (else Android leaves the app)
export const BackHandler = {
  addEventListener: jest.fn((_event: 'hardwareBackPress', handler: Handler) => {
    handlers.push(handler)
    return { remove: () => void handlers.splice(handlers.indexOf(handler), 1) }
  }),
  press: (): boolean => [...handlers].reverse().some((handler) => handler() === true)
}
