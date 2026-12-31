import { useEffect, useRef } from 'react'
import { BackHandler } from 'react-native'

/** What back does. Return `false` to leave this press to whatever is behind; anything else, or nothing, and it's been handled. */
export type BackButtonHandler = () => boolean | void

export type UseBackButtonOptions = {
  /** Listen or not, since a hook can't be conditional. Default true. */
  active?: boolean
}

/** Android's back button or gesture, for as long as this component is mounted and `active`. The last one to start listening is asked first. */
export function useBackButton(onBack: BackButtonHandler, { active = true }: UseBackButtonOptions = {}): void {
  // The latest handler, read when back is pressed. Listening again for each new one would move this in front of whatever opened after it
  const onBackRef = useRef(onBack)
  useEffect(() => {
    onBackRef.current = onBack
  })

  useEffect(() => {
    if (!active) return
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => onBackRef.current() !== false)
    return () => subscription.remove()
  }, [active])
}
