import {setLocale} from '@/i18n'
import {preferredLanguage, supportedLanguage} from '@/i18n/language'
import {useGlobalStateStore} from '@/utils/global-state'

export function initGlobalState() {
    const globalState = useGlobalStateStore()
    document.documentElement.setAttribute('data-theme', globalState.curThemeName)
    document.documentElement.setAttribute('hide-scrollbar', String(globalState.hideScroller))
    setLocale(preferredLanguage(globalState.language))
}

export function updateLanguage(code) {
    if (!supportedLanguage(code)) return
    setLocale(code)
    useGlobalStateStore().updateLanguage(code)
}

export function updateTheme(code) {
    if (code === 'dark' || code === 'light' || code === 'green') {
        const globalState = useGlobalStateStore();
        document.documentElement.setAttribute('data-theme', code);
        globalState.updateTheme(code);
    }
}

export function switchTheme() {
    const globalState = useGlobalStateStore();

    let curThemeName = document.documentElement.getAttribute("data-theme")
    let themeName = 'dark'
    if (curThemeName === 'dark') {
        themeName = 'green'
    } else if (curThemeName === 'green') {
        themeName = 'light'
    }
    document.documentElement.setAttribute('data-theme', themeName);
    globalState.updateTheme(themeName);
}
